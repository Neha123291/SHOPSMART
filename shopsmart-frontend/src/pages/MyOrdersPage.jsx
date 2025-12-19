import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchOrders, fetchFeedback } from '../services/api';

function MyOrdersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [existingFeedback, setExistingFeedback] = useState({});
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedOrders, setExpandedOrders] = useState(new Set());

  useEffect(() => {
    // Reload orders when user changes
    if (user) {
      loadOrders();
    } else {
      setLoading(false);
      setOrders([]);
    }
  }, [user]);

  const loadOrders = async () => {
    try {
      setLoading(true);
      
      // Check if user is logged in
      if (!user) {
        console.warn('User not logged in');
        setOrders([]);
        return;
      }

      // Load orders
      const data = await fetchOrders();
      
      // Backend returns { orders: [...], count: ... } or array directly
      const ordersArray = Array.isArray(data) 
        ? data 
        : (data.orders || []);
      
      // Sort by most recent first
      const sortedOrders = ordersArray.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      
      setOrders(sortedOrders);

      // Load existing feedback to check which orders already have feedback
      try {
        const feedbackData = await fetchFeedback();
        // Backend returns { feedback: [...], count: ... } or array directly
        const feedbackArray = Array.isArray(feedbackData) 
          ? feedbackData 
          : (feedbackData.feedback || []);
        const feedbackMap = {};
        feedbackArray.forEach(fb => {
          feedbackMap[fb.orderId] = true;
        });
        setExistingFeedback(feedbackMap);
      } catch (feedbackError) {
        console.error('Error loading feedback:', feedbackError);
        // Continue even if feedback loading fails
      }
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
      
      // Show user-friendly error message
      if (error.message && error.message.includes('Authentication')) {
        alert('Please log in to view your orders.');
      } else {
        alert('Failed to load orders. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = filterStatus === 'all'
    ? orders
    : orders.filter(order => order.status === filterStatus);

  const getStatusColor = (status) => {
    const colors = {
      'Placed': 'bg-blue-100 text-blue-800 border-blue-300',
      'Packed': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'Shipped': 'bg-purple-100 text-purple-800 border-purple-300',
      'Delivered': 'bg-green-100 text-green-800 border-green-300'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const handleLeaveFeedback = (orderId) => {
    navigate(`/feedback/${orderId}`);
  };

  const toggleOrderDetails = (orderId) => {
    const newExpanded = new Set(expandedOrders);
    if (newExpanded.has(orderId)) {
      newExpanded.delete(orderId);
    } else {
      newExpanded.add(orderId);
    }
    setExpandedOrders(newExpanded);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading your orders...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">My Orders</h1>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-blue-600 hover:underline font-semibold"
          >
            ← Continue Shopping
          </button>
          <button
            onClick={loadOrders}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-semibold"
          >
            {loading ? 'Loading...' : '🔄 Refresh'}
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="mb-6 bg-white p-4 rounded-lg shadow flex items-center gap-4">
        <label className="font-semibold">Filter by Status:</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">All Orders ({orders.length})</option>
          <option value="Placed">Placed ({orders.filter(o => o.status === 'Placed').length})</option>
          <option value="Packed">Packed ({orders.filter(o => o.status === 'Packed').length})</option>
          <option value="Shipped">Shipped ({orders.filter(o => o.status === 'Shipped').length})</option>
          <option value="Delivered">Delivered ({orders.filter(o => o.status === 'Delivered').length})</option>
        </select>
        <span className="text-gray-600 text-sm ml-auto">
          {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-lg shadow">
          <div className="text-6xl mb-4">📦</div>
          <h2 className="text-2xl font-bold mb-2">No orders found</h2>
          <p className="text-gray-600 mb-6">
            {filterStatus === 'all' 
              ? "You haven't placed any orders yet." 
              : `No orders with status "${filterStatus}"`}
          </p>
          {filterStatus === 'all' && (
            <button
              onClick={() => navigate('/')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              Start Shopping
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map(order => (
            <div key={order.orderId} className="bg-white rounded-lg shadow hover:shadow-lg transition">
              <div className="p-6">
                {/* Order Header - Simplified: Only Order ID, Status, and Amount */}
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-600">Order ID</p>
                    <p className="font-bold text-lg">{order.orderId}</p>
                  </div>
                  <div className="text-right flex items-center gap-6">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Status</p>
                      <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold border-2 ${getStatusColor(order.status)}`}>
                        {order.status || 'Placed'}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Amount</p>
                      <p className="font-bold text-xl text-blue-600">
                        ${(order.total || order.totalAmount || 0).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Details Button */}
                <div className="mt-4 pt-4 border-t">
                  <button
                    onClick={() => toggleOrderDetails(order.orderId)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition font-semibold text-sm"
                  >
                    {expandedOrders.has(order.orderId) ? '▼ Hide Details' : '▶ Show Order Details'}
                  </button>
                </div>

                {/* Expanded Order Details */}
                {expandedOrders.has(order.orderId) && (
                  <div className="mt-4 pt-4 border-t space-y-4">
                    {/* Order Date */}
                    <div>
                      <h3 className="font-bold text-lg mb-2">Order Information</h3>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-gray-700">
                          <span className="font-semibold">Placed on:</span> {
                            order.createdAt 
                              ? `${new Date(order.createdAt).toLocaleDateString()} at ${new Date(order.createdAt).toLocaleTimeString()}`
                              : 'Date not available'
                          }
                        </p>
                      </div>
                    </div>

                    {/* Order Items */}
                    {order.items && order.items.length > 0 && (
                      <div>
                        <h3 className="font-bold text-lg mb-3">Order Items ({order.items.length})</h3>
                        <div className="space-y-2 bg-gray-50 p-4 rounded-lg">
                          {order.items.map((item, index) => (
                            <div key={index} className="flex justify-between items-center">
                              <div>
                                <p className="font-semibold text-gray-800">{item.name}</p>
                                <p className="text-sm text-gray-600">
                                  Quantity: {item.quantity} × ${(item.price || 0).toFixed(2)}
                                </p>
                              </div>
                              <p className="font-bold text-blue-600">
                                ${((item.price || 0) * (item.quantity || 0)).toFixed(2)}
                              </p>
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 flex justify-between items-center font-bold text-lg pt-3 border-t">
                          <span>Order Total:</span>
                          <span className="text-blue-600">
                            ${(order.total || order.totalAmount || 0).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Shipping Address */}
                    {order.shippingAddress && (
                      <div>
                        <h3 className="font-bold text-lg mb-3">Shipping Address</h3>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="text-gray-700 space-y-1">
                            <p className="font-semibold">{order.shippingAddress.fullName}</p>
                            <p>{order.shippingAddress.address}</p>
                            <p>{order.shippingAddress.city}, {order.shippingAddress.zipCode}</p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Contact Info (if available) */}
                    {order.contactInfo && (
                      <div>
                        <h3 className="font-bold text-lg mb-3">Contact Information</h3>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <div className="text-gray-700 space-y-1">
                            {order.contactInfo.email && (
                              <p><span className="font-semibold">Email:</span> {order.contactInfo.email}</p>
                            )}
                            {order.contactInfo.phone && (
                              <p><span className="font-semibold">Phone:</span> {order.contactInfo.phone}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Payment Method (if available) */}
                    {order.paymentMethod && (
                      <div>
                        <h3 className="font-bold text-lg mb-3">Payment Method</h3>
                        <div className="bg-gray-50 p-4 rounded-lg">
                          <p className="text-gray-700 capitalize">{order.paymentMethod.replace('_', ' ')}</p>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-4 border-t flex gap-3">
                      <button
                        onClick={() => navigate(`/order-tracking/${order.orderId}`)}
                        className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition font-semibold flex items-center justify-center gap-2"
                      >
                        <span>📍</span> Track Order
                      </button>
                      
                      {order.status === 'Delivered' && !existingFeedback[order.orderId] && (
                        <button
                          onClick={() => handleLeaveFeedback(order.orderId)}
                          className="flex-1 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition font-semibold flex items-center justify-center gap-2"
                        >
                          <span>✍️</span> Leave Feedback
                        </button>
                      )}

                      {order.status === 'Delivered' && existingFeedback[order.orderId] && (
                        <button
                          onClick={() => navigate('/my-feedback')}
                          className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition font-semibold flex items-center justify-center gap-2"
                        >
                          <span>✓</span> Feedback Submitted
                        </button>
                      )}
                    </div>

                    {/* Feedback Status Message */}
                    {order.status === 'Delivered' && (
                      <div className={`mt-4 p-3 rounded-lg text-sm ${
                        existingFeedback[order.orderId] 
                          ? 'bg-green-50 text-green-800 border border-green-200'
                          : 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                      }`}>
                        {existingFeedback[order.orderId] 
                          ? '✓ You have submitted feedback for this order. View it in "My Feedback" section.'
                          : '⚠️ This order has been delivered. Please share your feedback to help us improve!'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default MyOrdersPage;

