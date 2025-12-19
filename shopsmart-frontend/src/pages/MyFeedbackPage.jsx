import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchFeedback, fetchOrders } from '../services/api';
import SentimentTag from '../components/SentimentTag';

function MyFeedbackPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [feedback, setFeedback] = useState([]);
  const [orders, setOrders] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterSentiment, setFilterSentiment] = useState('all');

  useEffect(() => {
    if (user) {
      loadFeedback();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadFeedback = async () => {
    try {
      // Load feedback
      const data = await fetchFeedback();
      
      // Backend returns { feedback: [...], count: ... } or array directly
      let feedbackArray = [];
      
      if (Array.isArray(data)) {
        feedbackArray = data;
      } else if (data && typeof data === 'object') {
        if (Array.isArray(data.feedback)) {
          feedbackArray = data.feedback;
        } else if (Array.isArray(data.items)) {
          feedbackArray = data.items;
        }
      }
      
      // Sort by most recent first
      const sorted = feedbackArray.sort((a, b) => {
        const dateA = new Date(a?.createdAt || 0);
        const dateB = new Date(b?.createdAt || 0);
        return dateB - dateA;
      });
      
      setFeedback([...sorted]);

      // Load orders to get order details
      try {
        const ordersData = await fetchOrders();
        const ordersArray = Array.isArray(ordersData) ? ordersData : (ordersData.orders || []);
        const ordersMap = {};
        ordersArray.forEach(order => {
          ordersMap[order.orderId] = order;
        });
        setOrders(ordersMap);
      } catch (ordersError) {
        console.error('Error loading orders:', ordersError);
        // Continue even if orders loading fails
      }
    } catch (error) {
      console.error('Error loading feedback:', error);
      setFeedback([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredFeedback = filterSentiment === 'all'
    ? feedback
    : feedback.filter(f => f.sentiment === filterSentiment);

  const stats = {
    total: feedback.length,
    positive: feedback.filter(f => f.sentiment === 'POSITIVE').length,
    neutral: feedback.filter(f => f.sentiment === 'NEUTRAL').length,
    negative: feedback.filter(f => f.sentiment === 'NEGATIVE').length
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading your feedback...</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Feedback</h1>
        <button
          onClick={() => navigate('/my-orders')}
          className="text-blue-600 hover:underline font-semibold"
        >
          ← Back to My Orders
        </button>
      </div>

      {/* Stats Cards */}
      {feedback.length > 0 && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <p className="text-sm text-gray-600 mb-1">Total</p>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <p className="text-sm text-gray-600 mb-1">Positive</p>
            <p className="text-2xl font-bold text-green-600">{stats.positive}</p>
            <p className="text-xs text-gray-500 mt-1">
              {stats.total > 0 ? Math.round((stats.positive / stats.total) * 100) : 0}%
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <p className="text-sm text-gray-600 mb-1">Neutral</p>
            <p className="text-2xl font-bold text-gray-600">{stats.neutral}</p>
            <p className="text-xs text-gray-500 mt-1">
              {stats.total > 0 ? Math.round((stats.neutral / stats.total) * 100) : 0}%
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg shadow text-center">
            <p className="text-sm text-gray-600 mb-1">Negative</p>
            <p className="text-2xl font-bold text-red-600">{stats.negative}</p>
            <p className="text-xs text-gray-500 mt-1">
              {stats.total > 0 ? Math.round((stats.negative / stats.total) * 100) : 0}%
            </p>
          </div>
        </div>
      )}

      {/* Filter */}
      {feedback.length > 0 && (
        <div className="mb-6 bg-white p-4 rounded-lg shadow flex items-center gap-4">
          <label className="font-semibold">Filter by Sentiment:</label>
          <select
            value={filterSentiment}
            onChange={(e) => setFilterSentiment(e.target.value)}
            className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Feedback ({feedback.length})</option>
            <option value="POSITIVE">Positive ({stats.positive})</option>
            <option value="NEUTRAL">Neutral ({stats.neutral})</option>
            <option value="NEGATIVE">Negative ({stats.negative})</option>
          </select>
          <span className="text-gray-600 text-sm ml-auto">
            {filteredFeedback.length} feedback{filteredFeedback.length !== 1 ? 's' : ''}
          </span>
        </div>
      )}

      {/* Feedback List */}
      {filteredFeedback.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-lg shadow">
          <div className="text-6xl mb-4">💬</div>
          <h2 className="text-2xl font-bold mb-2">No feedback found</h2>
          <p className="text-gray-600 mb-6">
            {filterSentiment === 'all'
              ? "You haven't submitted any feedback yet."
              : `No ${filterSentiment.toLowerCase()} feedback found.`}
          </p>
          
          {feedback.length === 0 && (
            <button
              onClick={() => navigate('/my-orders')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              View My Orders
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredFeedback.map(item => {
            const order = orders[item.orderId];
            return (
              <div key={item.feedbackId || item.orderId} className="bg-white rounded-lg shadow hover:shadow-lg transition">
                <div className="p-6">
                  {/* Feedback Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm text-gray-600">Order ID</p>
                      <p className="font-bold text-lg">{item.orderId}</p>
                      {order && (
                        <p className="text-sm text-gray-500 mt-1">
                          Order Total: ${(order.total || order.totalAmount || 0).toFixed(2)} • {order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}
                        </p>
                      )}
                      <p className="text-sm text-gray-500 mt-1">
                        Submitted on {new Date(item.createdAt).toLocaleDateString()} at{' '}
                        {new Date(item.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <SentimentTag sentiment={item.sentiment} />
                  </div>

                  {/* Order Items Preview */}
                  {order && order.items && order.items.length > 0 && (
                    <div className="mb-4 p-3 bg-gray-50 rounded">
                      <p className="text-xs text-gray-600 mb-2">Order Items:</p>
                      <div className="space-y-1">
                        {order.items.slice(0, 3).map((orderItem, index) => (
                          <p key={index} className="text-sm text-gray-700">
                            • {orderItem.name} (x{orderItem.quantity})
                          </p>
                        ))}
                        {order.items.length > 3 && (
                          <p className="text-sm text-gray-500 italic">
                            +{order.items.length - 3} more item{order.items.length - 3 !== 1 ? 's' : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Feedback Text */}
                  <div className="border-t pt-4 mb-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Your Feedback:</p>
                    <p className="text-gray-700 leading-relaxed bg-blue-50 p-4 rounded border-l-4 border-blue-500">
                      "{item.feedback}"
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="border-t pt-4 flex gap-3">
                    <button
                      onClick={() => navigate(`/order-tracking/${item.orderId}`)}
                      className="flex-1 text-blue-600 hover:bg-blue-50 py-2 rounded-lg transition font-semibold border-2 border-blue-600"
                    >
                      📍 View Order Details
                    </button>
                    <button
                      onClick={() => navigate('/my-orders')}
                      className="flex-1 text-gray-600 hover:bg-gray-50 py-2 rounded-lg transition font-semibold border-2 border-gray-300"
                    >
                      📦 Back to Orders
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyFeedbackPage;

