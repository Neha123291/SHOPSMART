import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts, fetchOrders, fetchFeedback } from '../../services/api';

function AdminDashboard() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    totalFeedback: 0,
    positiveFeedback: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [products, orders, feedback] = await Promise.all([
        fetchProducts().catch(err => {
          console.error('Error fetching products:', err);
          return [];
        }),
        fetchOrders().catch(err => {
          console.error('Error fetching orders:', err);
          return [];
        }),
        fetchFeedback().catch(err => {
          console.error('Error fetching feedback:', err);
          return [];
        })
      ]);

      // Ensure products is an array
      const productsArray = Array.isArray(products) ? products : [];
      
      // Calculate revenue - handle both total and totalAmount fields
      const revenue = Array.isArray(orders) 
        ? orders.reduce((sum, order) => sum + (order.total || order.totalAmount || 0), 0)
        : 0;
      
      // Parse feedback response - handle both array and object responses
      let feedbackArray = [];
      if (Array.isArray(feedback)) {
        feedbackArray = feedback;
      } else if (feedback && typeof feedback === 'object') {
        feedbackArray = feedback.feedback || feedback.items || [];
      }
      
      const positive = feedbackArray.filter(f => f.sentiment === 'POSITIVE').length;

      setStats({
        totalProducts: productsArray.length,
        totalOrders: Array.isArray(orders) ? orders.length : 0,
        totalRevenue: revenue,
        totalFeedback: feedbackArray.length,
        positiveFeedback: positive
      });
    } catch (error) {
      console.error('Error loading dashboard:', error);
      // Ensure stats are set even on error
      setStats(prev => ({
        ...prev,
        totalProducts: prev.totalProducts || 0
      }));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Total Products</p>
          <p className="text-3xl font-bold text-blue-600">{stats.totalProducts || 0}</p>
          <p className="text-xs text-gray-500 mt-1">Active products in catalog</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Total Orders</p>
          <p className="text-3xl font-bold text-green-600">{stats.totalOrders}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Total Revenue</p>
          <p className="text-3xl font-bold text-purple-600">${stats.totalRevenue.toFixed(2)}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-gray-600 text-sm mb-1">Positive Feedback</p>
          <p className="text-3xl font-bold text-yellow-600">
            {stats.totalFeedback > 0 ? Math.round((stats.positiveFeedback / stats.totalFeedback) * 100) : 0}%
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {stats.positiveFeedback} of {stats.totalFeedback} feedback
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid md:grid-cols-3 gap-6">
        <Link
          to="/admin/products"
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition text-center block"
        >
          <div className="text-5xl mb-3">📦</div>
          <h3 className="font-bold text-xl mb-2">Manage Products</h3>
          <p className="text-sm text-gray-600">Add, edit, or delete products</p>
        </Link>

        <Link
          to="/admin/orders"
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition text-center block"
        >
          <div className="text-5xl mb-3">📋</div>
          <h3 className="font-bold text-xl mb-2">Manage Orders</h3>
          <p className="text-sm text-gray-600">View and update order status</p>
        </Link>

        <Link
          to="/admin/feedback"
          className="bg-white p-6 rounded-lg shadow hover:shadow-lg transition text-center block"
        >
          <div className="text-5xl mb-3">💬</div>
          <h3 className="font-bold text-xl mb-2">Customer Feedback</h3>
          <p className="text-sm text-gray-600">View sentiment analysis</p>
        </Link>
      </div>
    </div>
  );
}

export default AdminDashboard;