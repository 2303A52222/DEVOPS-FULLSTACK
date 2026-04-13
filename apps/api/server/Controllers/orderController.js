import orderModel from "../Models/OrderModel.js";
import userModel from  "../Models/userModel.js"
import foodModel from "../Models/FoodModel.js";
import Stripe from  "stripe"
import mongoose from "mongoose";

const itemBelongsToOwner = (item, ownerContext) => {
    if (!item || !ownerContext?.ownerId) {
        return false;
    }

    const itemOwnerId = String(item.ownerId || "");
    const itemRestaurant = String(item.ownerRestaurantName || "").trim().toLowerCase();
    const hasOwnerMetadata = Boolean(itemOwnerId || itemRestaurant);

    // Legacy/admin-created items can be unassigned. Keep them visible in owner portals
    // so incoming orders are not lost from the workflow.
    if (!hasOwnerMetadata) {
        return true;
    }

    if (itemOwnerId && itemOwnerId === ownerContext.ownerId) {
        return true;
    }

    if (itemRestaurant && itemRestaurant === ownerContext.ownerRestaurantNameLower) {
        return true;
    }

    return false;
};

const getOwnerContext = async (ownerId) => {
    const owner = await userModel.findById(ownerId).select("restaurantName role");
    if (!owner || owner.role !== "owner") {
        return {
            ownerId: String(ownerId || ""),
            ownerRestaurantName: "",
            ownerRestaurantNameLower: "",
            singleOwnerMode: false
        };
    }

    const ownerCount = await userModel.countDocuments({ role: "owner" });
    const ownerRestaurantName = String(owner.restaurantName || "").trim();

    return {
        ownerId: String(ownerId),
        ownerRestaurantName,
        ownerRestaurantNameLower: ownerRestaurantName.toLowerCase(),
        singleOwnerMode: ownerCount === 1
    };
};

const getDefaultOwnerForUnassignedFoods = async () => {
    const ownerCount = await userModel.countDocuments({ role: "owner" });
    if (ownerCount !== 1) {
        return null;
    }
    const owner = await userModel.findOne({ role: "owner" }).select("_id restaurantName");
    if (!owner) {
        return null;
    }
    return {
        ownerId: String(owner._id),
        ownerRestaurantName: String(owner.restaurantName || "")
    };
};

const datasetHasOwnerMetadata = (orders = []) => {
    return orders.some((order) =>
        (order.items || []).some((item) => Boolean(item?.ownerId || item?.ownerRestaurantName))
    );
};

const validOrderStatuses = [
    "Food Processing",
    "Preparing",
    "Out for Delivery",
    "Delivered",
    "Cancelled"
];

const normalizeIncomingItems = (items) => {
    const normalizedItems = [];
    (items || []).forEach((item) => {
        const id = String(item?._id || item?.id || "");
        const name = String(item?.name || "").trim();
        const quantity = Number(item?.quantity || 0);
        if (quantity <= 0) {
            return;
        }

        normalizedItems.push({
            id,
            name,
            quantity,
            ownerId: String(item?.ownerId || ""),
            ownerRestaurantName: String(item?.ownerRestaurantName || "").trim(),
            description: String(item?.description || ""),
            image: String(item?.image || ""),
            category: String(item?.category || ""),
            price: Number(item?.price || 0)
        });
    });
    return normalizedItems;
};

const isValidMongoId = (id) => mongoose.Types.ObjectId.isValid(String(id || ""));

const normalizeFoodName = (value) => {
    return String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
};

const buildOrderItemsFromFoods = (foods, quantityByFoodId, fallbackOwner = null) => {
    return foods.map((food) => ({
        _id: String(food._id),
        ownerId: food.ownerId ? String(food.ownerId) : (fallbackOwner?.ownerId || ""),
        ownerRestaurantName: food.ownerRestaurantName || fallbackOwner?.ownerRestaurantName || "",
        name: food.name,
        description: food.description,
        image: food.image,
        category: food.category,
        price: Number(food.price || 0),
        quantity: Number(quantityByFoodId[String(food._id)] || 0)
    }));
};

const getStripeClient = () => {
    const key = String(process.env.STRIPE_SECRET_KEY || "").trim();
    if (!key || key === "sk_test_123") {
        return null;
    }

    if (!/^sk_(test|live)_/.test(key)) {
        return null;
    }

    return new Stripe(key);
};


//Placing user order for frontend
const placeOrder = async (req,res)=> {
    const frontend_url = String(process.env.FRONTEND_URL || req.headers.origin || "http://localhost:4000").trim();
    try {
        if (!Array.isArray(req.body.items) || req.body.items.length === 0) {
            return res.json({ success: false, message: "Cart is empty" });
        }

        const requestedItems = normalizeIncomingItems(req.body.items);
        if (requestedItems.length === 0) {
            return res.json({ success: false, message: "No valid items found in cart" });
        }

        const requestedFoodIds = [...new Set(requestedItems.map((item) => item.id).filter((id) => isValidMongoId(id)))];
        const requestedFoodNames = [...new Set(requestedItems.map((item) => item.name).filter(Boolean))];

        const [foodsByIds, foodsByNames] = await Promise.all([
            requestedFoodIds.length > 0 ? foodModel.find({ _id: { $in: requestedFoodIds } }) : Promise.resolve([]),
            requestedFoodNames.length > 0 ? foodModel.find({ name: { $in: requestedFoodNames } }) : Promise.resolve([])
        ]);

        const foodByIdMap = new Map(foodsByIds.map((food) => [String(food._id), food]));
        const foodByNameMap = new Map(foodsByNames.map((food) => [normalizeFoodName(food.name), food]));

        const resolvedFoodById = new Map();
        const quantityByFoodId = {};

        requestedItems.forEach((item) => {
            let matchedFood = null;

            if (isValidMongoId(item.id)) {
                matchedFood = foodByIdMap.get(String(item.id)) || null;
            }

            if (!matchedFood && item.name) {
                matchedFood = foodByNameMap.get(normalizeFoodName(item.name)) || null;
            }

            if (!matchedFood) {
                return;
            }

            const resolvedId = String(matchedFood._id);
            resolvedFoodById.set(resolvedId, matchedFood);
            quantityByFoodId[resolvedId] = (quantityByFoodId[resolvedId] || 0) + Number(item.quantity || 0);
        });

        const foods = Array.from(resolvedFoodById.values());
        const fallbackOwner = await getDefaultOwnerForUnassignedFoods();

        const normalizedItems = foods.length > 0
            ? buildOrderItemsFromFoods(foods, quantityByFoodId, fallbackOwner)
            : requestedItems.map((item) => ({
                _id: String(item.id || normalizeFoodName(item.name)),
                ownerId: String(item.ownerId || fallbackOwner?.ownerId || ""),
                ownerRestaurantName: String(item.ownerRestaurantName || fallbackOwner?.ownerRestaurantName || "").trim(),
                name: item.name || "Food Item",
                description: String(item.description || ""),
                image: String(item.image || ""),
                category: String(item.category || ""),
                price: Number(item.price || 0),
                quantity: Number(item.quantity || 0)
            })).filter((item) => item.quantity > 0 && item.price >= 0);

        if (normalizedItems.length === 0) {
            return res.json({
                success: false,
                message: "Selected items are unavailable. Please refresh menu and add items again."
            });
        }
        const subTotal = normalizedItems.reduce((sum, item) => {
            return sum + (Number(item.price || 0) * Number(item.quantity || 0));
        }, 0);
        const deliveryCharge = subTotal > 0 ? 2 : 0;
        const totalAmount = subTotal + deliveryCharge;

        const newOrder = new orderModel ( {
            userId : req.body.userId,
            items : normalizedItems,
            amount : totalAmount,
            address : req.body.address
        })
        await newOrder.save();

        const line_items = normalizedItems.map((item)=>  ({
            price_data : {
                currency : "inr",
                product_data :  {
                    name : item.name,
                },
                unit_amount : Math.round(Number(item.price)*100*84)
            },
            quantity : item.quantity,
        }))
        if (deliveryCharge > 0) {
            line_items.push ( {
                price_data : {
                    currency : "inr",
                    product_data : {
                        name : "Delivery Charges"
                    },
                    unit_amount : 2*100*84
                },
                quantity :1
            })
        }

        const successUrl = `${frontend_url}/verify?success=true&orderId=${newOrder._id}`;
        const cancelUrl = `${frontend_url}/verify?success=false&orderId=${newOrder._id}`;

        const stripe = getStripeClient();
        if (!stripe) {
            return res.json({
                success : true,
                session_url: successUrl,
                message: "Mock payment mode active. Add STRIPE_SECRET_KEY for live checkout."
            });
        }

        try {
            const session = await stripe.checkout.sessions.create({
                line_items : line_items,
                mode : 'payment',
                success_url: successUrl,
                cancel_url : cancelUrl,
            })
            return res.json({success : true, session_url:session.url})
        } catch (stripeError) {
            console.error("Stripe session create failed:", stripeError?.message || stripeError)
            return res.json({
                success: true,
                session_url: successUrl,
                message: "Payment gateway is temporarily unavailable. Order was created."
            })
        }
    } catch (error) {
        console.error(error);
        res.json ( {success : false, message : error?.message || "Payment initialization failed"})
        
    }
}

const verifyOrder = async(req, res)=> {
    const {orderId, success} = req.body;
    try {
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: "Order not found" });
        }

        if (success== "true") {
            await orderModel.findByIdAndUpdate(orderId, {payment:true});
            await userModel.findByIdAndUpdate(order.userId, {cartData : {}});
            res.json ({success : true, message : "Paid" })
        } else {
            await orderModel.findByIdAndDelete(orderId);
            res.json({success : false, message : "Not Paid"})
        }
    } catch (error) {
       console.log(error);
       res.json({success : false, message : "Error"})
    }
}

// user orders for frontend

const userOrder = async (req,res)=> {
   try {
    const orders = await orderModel.find({userId:req.body.userId});
    res.json ( {success : true, data : orders})
   } catch (error) {
    console.log(error);
    res.json ({success : false, message : error})
   }
}

// Listing orders from admin panel

const listOrders = async (req, res) => {
    try {
        const orders = await orderModel.find({});
        res.json ( {success : true, data : orders})
    } catch (error) {
        console.log(error);
        res.json({success : false, message : "Error"})
        
    }
}
//API for updating order status

const updateStatus = async (req, res)=> {
   try {
    await orderModel.findByIdAndUpdate(req.body.orderId,{status : req.body.status})
    res.json ( {success : true, message : "Status Update"})
   } catch (error) {
    console.log(error);
    res.json ({success :false, message : "Error"})
    
   }
}

const listOwnerOrders = async (req, res) => {
    try {
        const ownerContext = await getOwnerContext(req.userId);
        const orders = await orderModel.find({});
        const hasMetadata = datasetHasOwnerMetadata(orders);
        const ownerOrders = orders
            .map((order) => {
                const ownerItems = hasMetadata
                    ? (order.items || []).filter((item) => itemBelongsToOwner(item, ownerContext))
                    : (order.items || []);
                if (ownerItems.length === 0) {
                    return null;
                }

                const ownerAmount = ownerItems.reduce((sum, item) => {
                    return sum + (Number(item.price || 0) * Number(item.quantity || 0));
                }, 0);

                return {
                    _id: order._id,
                    userId: order.userId,
                    address: order.address,
                    status: order.status,
                    date: order.date,
                    payment: order.payment,
                    items: ownerItems,
                    amount: ownerAmount
                };
            })
            .filter(Boolean);

        res.json({ success: true, data: ownerOrders });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const updateOwnerOrderStatus = async (req, res) => {
    try {
        const { orderId, status } = req.body;
        const ownerContext = await getOwnerContext(req.userId);
        if (!validOrderStatuses.includes(status)) {
            return res.json({ success: false, message: "Invalid order status" });
        }
        const order = await orderModel.findById(orderId);
        if (!order) {
            return res.json({ success: false, message: "Order not found" });
        }

        const metadataProbeOrders = await orderModel.find({}).select("items");
        const hasMetadata = datasetHasOwnerMetadata(metadataProbeOrders);

        const ownsAtLeastOneItem = hasMetadata
            ? (order.items || []).some((item) => itemBelongsToOwner(item, ownerContext))
            : true;
        if (!ownsAtLeastOneItem) {
            return res.json({ success: false, message: "You are not allowed to update this order" });
        }

        await orderModel.findByIdAndUpdate(orderId, { status });
        res.json({ success: true, message: "Status Update" });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

const getOwnerSummary = async (req, res) => {
    try {
        const ownerContext = await getOwnerContext(req.userId);
        const orders = await orderModel.find({});
        const hasMetadata = datasetHasOwnerMetadata(orders);
        const ownerOrders = orders
            .map((order) => {
                const ownerItems = hasMetadata
                    ? (order.items || []).filter((item) => itemBelongsToOwner(item, ownerContext))
                    : (order.items || []);
                if (ownerItems.length === 0) {
                    return null;
                }

                const ownerAmount = ownerItems.reduce((sum, item) => {
                    return sum + (Number(item.price || 0) * Number(item.quantity || 0));
                }, 0);

                return {
                    _id: order._id,
                    status: order.status,
                    payment: order.payment,
                    date: order.date,
                    amount: ownerAmount,
                    itemCount: ownerItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
                };
            })
            .filter(Boolean);

        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const totalOrders = ownerOrders.length;
        const deliveredOrders = ownerOrders.filter((order) => order.status === "Delivered").length;
        const outForDeliveryOrders = ownerOrders.filter((order) => order.status === "Out for Delivery").length;
        const cancelledOrders = ownerOrders.filter((order) => order.status === "Cancelled").length;
        const pendingOrders = ownerOrders.filter((order) => !["Delivered", "Cancelled"].includes(order.status)).length;
        const todayOrders = ownerOrders.filter((order) => new Date(order.date) >= startOfToday).length;
        const totalRevenue = ownerOrders.reduce((sum, order) => {
            if (!order.payment || order.status === "Cancelled") {
                return sum;
            }
            return sum + Number(order.amount || 0);
        }, 0);

        const weekBuckets = Array.from({ length: 7 }, (_, index) => {
            const date = new Date(startOfToday);
            date.setDate(startOfToday.getDate() - (6 - index));
            const label = date.toLocaleDateString("en-US", { weekday: "short" });
            return {
                key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
                label,
                orders: 0,
                revenue: 0
            };
        });

        const bucketMap = weekBuckets.reduce((acc, bucket) => {
            acc[bucket.key] = bucket;
            return acc;
        }, {});

        ownerOrders.forEach((order) => {
            const orderDate = new Date(order.date);
            const key = `${orderDate.getFullYear()}-${orderDate.getMonth()}-${orderDate.getDate()}`;
            if (!bucketMap[key]) {
                return;
            }

            bucketMap[key].orders += 1;
            if (order.payment && order.status !== "Cancelled") {
                bucketMap[key].revenue += Number(order.amount || 0);
            }
        });

        res.json({
            success: true,
            data: {
                totalOrders,
                pendingOrders,
                deliveredOrders,
                outForDeliveryOrders,
                cancelledOrders,
                todayOrders,
                totalRevenue,
                weekTrend: weekBuckets
            }
        });
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: "Error" });
    }
};

export  {placeOrder, verifyOrder, userOrder,listOrders,updateStatus,listOwnerOrders,updateOwnerOrderStatus,getOwnerSummary}
