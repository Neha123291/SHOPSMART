import React, { useState, useEffect } from 'react';
import { fetchOrders, updateOrderStatus } from '../../services/api';

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [expandedOrders, setExpandedOrders] = useState(new Set());

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await fetchOrders();
      
      // Ensure data is an array
      const ordersArray = Array.isArray(data) ? data : [];
      
      // Sort by most recent first
      const sortedOrders = ordersArray.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        return dateB - dateA;
      });
      
      setOrders(sortedOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
      setOrders([]);
      alert('Failed to load orders. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrders(orders.map(order =>
        order.orderId === orderId ? { ...order, status: newStatus } : order
      ));
      alert('Order status updated successfully');
    } catch (error) {
      alert('Failed to update order status');
      console.error('Update error:', error);
    }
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

  const filteredOrders = filterStatus === 'all'
    ? orders
    : orders.filter(order => order.status === filterStatus);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading orders...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Order Management</h1>

      {/* Filter */}
      <div className="mb-6 bg-white p-4 rounded-lg shadow">
        <label className="font-semibold mr-4">Filter by Status:</label>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Orders</option>
          <option value="Placed">Placed</option>
          <option value="Packed">Packed</option>
          <option value="Shipped">Shipped</option>
          <option value="Delivered">Delivered</option>
        </select>
        <span className="ml-4 text-gray-600">
          Showing {filteredOrders.length} of {orders.length} orders
        </span>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow">
            No orders found.
          </div>
        ) : (
          filteredOrders.map(order => (
            <div key={order.orderId} className="bg-white p-6 rounded-lg shadow">
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-bold text-lg">Order #{order.orderId}</p>
                  <p className="text-sm text-gray-600">
                    {order.createdAt 
                      ? `${new Date(order.createdAt).toLocaleDateString()} at ${new Date(order.createdAt).toLocaleTimeString()}`
                      : 'Date not available'}
                  </p>
                </div>
                <div className="text-right flex items-center gap-6">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Total Amount</p>
                    <p className="font-bold text-xl text-blue-600">
                      ${(order.total || order.totalAmount || 0).toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <label className="text-sm text-gray-600 mr-2 block mb-1">Status:</label>
                    <select
                      value={order.status || 'Placed'}
                      onChange={(e) => handleStatusChange(order.orderId, e.target.value)}
                      className="border border-gray-300 rounded px-3 py-1 text-sm focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Placed">Placed</option>
                      <option value="Packed">Packed</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                    </select>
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
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default AdminOrders;