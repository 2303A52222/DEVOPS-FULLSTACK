import React, { useEffect, useMemo, useState } from 'react'
import './Dashboard.css'
import axios from 'axios'
import { toast } from 'react-toastify'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const isRetryableError = (error) => {
  const status = Number(error?.response?.status || 0);
  if (!error?.response) {
    return true;
  }
  return status === 429 || status >= 500;
};

const initialSummary = {
  totalOrders: 0,
  pendingOrders: 0,
  deliveredOrders: 0,
  outForDeliveryOrders: 0,
  cancelledOrders: 0,
  todayOrders: 0,
  totalRevenue: 0,
  weekTrend: []
}

const buildWeekTrendFromOrders = (orders = []) => {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const buckets = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startOfToday)
    date.setDate(startOfToday.getDate() - (6 - index))
    return {
      key: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
      label: date.toLocaleDateString('en-US', { weekday: 'short' }),
      orders: 0,
      revenue: 0
    }
  })

  const bucketMap = buckets.reduce((acc, bucket) => {
    acc[bucket.key] = bucket
    return acc
  }, {})

  orders.forEach((order) => {
    const date = new Date(order.date)
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    if (!bucketMap[key]) {
      return
    }
    bucketMap[key].orders += 1
    if (order.payment && order.status !== 'Cancelled') {
      bucketMap[key].revenue += Number(order.amount || 0)
    }
  })

  return buckets
}

const buildSummaryFromOrders = (orders = []) => {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  return {
    totalOrders: orders.length,
    pendingOrders: orders.filter((order) => !['Delivered', 'Cancelled'].includes(order.status)).length,
    deliveredOrders: orders.filter((order) => order.status === 'Delivered').length,
    outForDeliveryOrders: orders.filter((order) => order.status === 'Out for Delivery').length,
    cancelledOrders: orders.filter((order) => order.status === 'Cancelled').length,
    todayOrders: orders.filter((order) => new Date(order.date) >= startOfToday).length,
    totalRevenue: orders.reduce((sum, order) => {
      if (!order.payment || order.status === 'Cancelled') {
        return sum
      }
      return sum + Number(order.amount || 0)
    }, 0),
    weekTrend: buildWeekTrendFromOrders(orders)
  }
}

const Dashboard = ({ url, token, ownerProfile }) => {
  const [summary, setSummary] = useState(initialSummary)
  const [loading, setLoading] = useState(true)

  const requestWithRetry = async (endpoint) => {
    const maxAttempts = 6
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        return await axios.get(endpoint, { headers: { token } })
      } catch (error) {
        if (attempt === maxAttempts || !isRetryableError(error)) {
          throw error
        }
        await wait(1200 * attempt)
      }
    }

    throw new Error('Unable to fetch dashboard data')
  }

  const loadSummary = async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true)
    }

    try {
      const response = await requestWithRetry(`${url}/api/order/owner/summary`)
      if (response.data.success) {
        const apiSummary = { ...initialSummary, ...response.data.data }
        if (Number(apiSummary.totalOrders || 0) > 0) {
          setSummary(apiSummary)
        } else {
          const orderListResponse = await requestWithRetry(`${url}/api/order/owner/list`)
          if (orderListResponse.data.success) {
            const fallbackSummary = buildSummaryFromOrders(orderListResponse.data.data || [])
            setSummary({ ...initialSummary, ...fallbackSummary })
          } else {
            setSummary(apiSummary)
          }
        }
      } else {
        const orderListResponse = await requestWithRetry(`${url}/api/order/owner/list`)
        if (orderListResponse.data.success) {
          const fallbackSummary = buildSummaryFromOrders(orderListResponse.data.data || [])
          setSummary({ ...initialSummary, ...fallbackSummary })
        } else {
          if (!silent) {
            toast.error(response.data.message || 'Unable to load dashboard')
          }
        }
      }
    } catch (error) {
      if (!silent) {
        toast.error(error?.response?.data?.message || 'Unable to load dashboard right now. Please try again.')
      }
    } finally {
      if (!silent) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    if (token) {
      loadSummary()
      const intervalId = setInterval(() => {
        loadSummary({ silent: true })
      }, 15000)

      return () => clearInterval(intervalId)
    }
  }, [token])

  const maxOrdersInWeek = useMemo(() => {
    const values = (summary.weekTrend || []).map((entry) => Number(entry.orders || 0))
    const max = Math.max(...values, 0)
    return max === 0 ? 1 : max
  }, [summary.weekTrend])

  return (
    <div className='dashboard add'>
      <div className='dashboard-header'>
        <h2>{ownerProfile?.restaurantName || 'Restaurant'} Dashboard</h2>
        <button className='add-btn' onClick={loadSummary} disabled={loading}>
          {loading ? 'Loading...' : 'Refresh'}
        </button>
      </div>

      <div className='kpi-grid'>
        <div className='kpi-card'>
          <p>Total Orders</p>
          <h3>{summary.totalOrders}</h3>
        </div>
        <div className='kpi-card'>
          <p>Today Orders</p>
          <h3>{summary.todayOrders}</h3>
        </div>
        <div className='kpi-card'>
          <p>Pending Orders</p>
          <h3>{summary.pendingOrders}</h3>
        </div>
        <div className='kpi-card'>
          <p>Out for Delivery</p>
          <h3>{summary.outForDeliveryOrders}</h3>
        </div>
        <div className='kpi-card'>
          <p>Delivered</p>
          <h3>{summary.deliveredOrders}</h3>
        </div>
        <div className='kpi-card'>
          <p>Cancelled</p>
          <h3>{summary.cancelledOrders}</h3>
        </div>
      </div>

      <div className='revenue-card'>
        <p>Total Revenue</p>
        <h3>${Number(summary.totalRevenue || 0).toFixed(2)}</h3>
        <span>Paid and non-cancelled owner orders</span>
      </div>

      <div className='trend-card'>
        <h3>Last 7 Days Order Trend</h3>
        <div className='bars'>
          {(summary.weekTrend || []).map((entry) => {
            const value = Number(entry.orders || 0)
            const height = `${Math.max(8, Math.round((value / maxOrdersInWeek) * 100))}%`
            return (
              <div key={entry.label} className='bar-col'>
                <div className='bar-wrap'>
                  <div className='bar' style={{ height }} title={`${entry.label}: ${value} orders`} />
                </div>
                <span>{entry.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
