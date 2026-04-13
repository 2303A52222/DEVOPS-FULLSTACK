import React from 'react'
import { Link } from 'react-router-dom'
import './Landing.css'

const Landing = () => {
  const protocol = window.location.protocol || 'http:'
  const host = window.location.hostname || 'localhost'
  const isLocalHost = host === 'localhost' || host === '127.0.0.1'
  const productionAdminUrl = 'https://admin-nine-lake-44.vercel.app'
  const productionRestaurantUrl = 'https://restaurant-olive-five.vercel.app'
  const adminPortalUrl = import.meta.env.VITE_ADMIN_PORTAL_URL
    || (isLocalHost ? `${protocol}//${host}:5174` : productionAdminUrl)
  const restaurantPortalUrl = import.meta.env.VITE_RESTAURANT_PORTAL_URL
    || (isLocalHost ? `${protocol}//${host}:5175` : productionRestaurantUrl)

  const portals = [
    {
      label: 'Customer',
      title: 'Order Food Instantly',
      description:
        'Browse menu, place orders, and track delivery from a polished customer experience.',
      action: 'Open Customer Portal',
      href: '/home',
      external: false,
    },
    {
      label: 'Restaurant',
      title: 'Manage Your Kitchen',
      description:
        'Create menu items, process restaurant-specific orders, and monitor owner analytics.',
      action: 'Open Restaurant Portal',
      href: restaurantPortalUrl,
      external: true,
    },
    {
      label: 'Admin',
      title: 'Control Operations',
      description:
        'View all orders, manage platform inventory, and supervise end-to-end platform health.',
      action: 'Open Admin Portal',
      href: adminPortalUrl,
      external: true,
    },
  ]

  return (
    <main className='landing'>
      <section className='landing-hero'>
        <p className='landing-kicker'>HungryBites Platform</p>
        <h1>Three Professional Portals, One Delivery Engine</h1>
        <p className='landing-subtitle'>
          Start from the portal that matches your role. Customer, Restaurant Owner, and Admin
          workflows are separated and connected to the same real-time backend.
        </p>
      </section>

      <section className='landing-grid'>
        {portals.map((portal, index) => (
          <article className='portal-card' style={{ animationDelay: `${index * 120}ms` }} key={portal.label}>
            <span className='portal-chip'>{portal.label}</span>
            <h2>{portal.title}</h2>
            <p>{portal.description}</p>
            {portal.external ? (
              <a href={portal.href} className='portal-action'>
                {portal.action}
              </a>
            ) : (
              <Link to={portal.href} className='portal-action'>
                {portal.action}
              </Link>
            )}
          </article>
        ))}
      </section>
    </main>
  )
}

export default Landing
