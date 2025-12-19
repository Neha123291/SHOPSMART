import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchOrderById, fetchFeedback } from '../services/api';

function OrderTrackingPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [hasFeedback, setHasFeedback] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (orderId) {
      loadOrder();
    }
  }, [orderId]);

  const loadOrder = async () => {
    try {
      const orderData = await fetchOrderById(orderId);
      
      // Remove userId/customerId from display (but keep in data for backend operations)
      if (orderData) {
        const { userId, customerId, ...orderWithoutUserId } = orderData;
        setOrder(orderWithoutUserId);
      } else {
        setOrder(null);
      }

      // Check if feedback already exists for this order
      try {
        const feedbackData = await fetchFeedback();
        const feedbackArray = Array.isArray(feedbackData) ? feedbackData : [];
        const feedbackExists = feedbackArray.some(fb => fb.orderId === orderId);
        setHasFeedback(feedbackExists);
      } catch (feedbackError) {
        console.error('Error checking feedback:', feedbackError);
        // Continue even if feedback check fails
      }
    } catch (error) {
      console.error('Error loading order:', error);
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  const getStatusSteps = () => {
    const steps = ['Placed', 'Packed', 'Shipped', 'Delivered'];
    const currentIndex = steps.indexOf(order?.status || 'Placed');
    return steps.map((step, index) => ({
      name: step,
      completed: index <= currentIndex
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading order details...</div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold mb-4">Order not found</h2>
        <button
          onClick={() => navigate('/')}
          className="text-blue-600 hover:underline"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/my-orders')}
        className="text-blue-600 hover:underline mb-6 flex items-center gap-2"
      >
        ← Back to My Orders
      </button>

      <h1 className="text-3xl font-bold mb-8">Order Tracking</h1>

      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-sm text-gray-600">Order ID</p>
            <p className="font-bold text-lg">{order.orderId}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">Order Date</p>
            <p className="font-bold">{new Date(order.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        {/* Status Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            {getStatusSteps().map((step, index) => (
              <React.Fragment key={step.name}>
                <div className="flex flex-col items-center flex-1">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${
                    step.completed ? 'bg-green-500' : 'bg-gray-300'
                  }`}>
                    {step.completed ? '✓' : index + 1}
                  </div>
                  <p className="text-xs mt-2 text-center font-medium">{step.name}</p>
                </div>
                {index < getStatusSteps().length - 1 && (
                  <div className={`flex-1 h-1 ${step.completed ? 'bg-green-500' : 'bg-gray-300'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Order Items */}
        <div className="border-t pt-6">
          <h3 className="font-bold text-lg mb-4">Order Items</h3>
          <div className="space-y-3">
            {order.items.map((item, index) => (
              <div key={index} className="flex justify-between items-center">
                <div>
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                </div>
                <p className="font-bold">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            ))}
          </div>
          <div className="border-t mt-4 pt-4 flex justify-between font-bold text-lg">
            <span>Total:</span>
            <span className="text-blue-600">${(order.total || order.totalAmount || 0).toFixed(2)}</span>
          </div>
        </div>

        {/* Shipping Address */}
        <div className="border-t mt-6 pt-6">
          <h3 className="font-bold text-lg mb-3">Shipping Address</h3>
          <div className="text-gray-700">
            <p className="font-semibold">{order.shippingAddress.fullName}</p>
            <p>{order.shippingAddress.address}</p>
            <p>{order.shippingAddress.city}, {order.shippingAddress.zipCode}</p>
          </div>
        </div>
      </div>

      {/* Feedback Section */}
      {order.status === 'Delivered' && (
        <div className="bg-white p-6 rounded-lg shadow">
          {hasFeedback ? (
            <div className="text-center">
              <div className="text-5xl mb-3">✓</div>
              <h3 className="text-xl font-bold mb-2">Feedback Submitted</h3>
              <p className="text-gray-600 mb-4">
                Thank you for sharing your feedback on this order!
              </p>
              <button
                onClick={() => navigate('/my-feedback')}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition font-semibold"
              >
                View My Feedback
              </button>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-5xl mb-3">💬</div>
              <h3 className="text-xl font-bold mb-2">Order Delivered!</h3>
              <p className="text-gray-600 mb-4">
                We'd love to hear about your experience with this order.
              </p>
              <button
                onClick={() => navigate(`/feedback/${order.orderId}`)}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition font-semibold text-lg"
              >
                ✍️ Leave Feedback
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default OrderTrackingPage;