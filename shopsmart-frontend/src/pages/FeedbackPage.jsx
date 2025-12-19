import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { submitFeedback, fetchOrderById } from '../services/api';
import SentimentTag from '../components/SentimentTag';

function FeedbackPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentiment, setSentiment] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [order, setOrder] = useState(null);
  const [orderLoading, setOrderLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (orderId) {
      loadOrder();
    }
  }, [orderId]);

  const loadOrder = async () => {
    try {
      setOrderLoading(true);
      const orderData = await fetchOrderById(orderId);
      setOrder(orderData);
      
      // Check if order is delivered
      if (orderData.status !== 'Delivered') {
        setError(`This order is not yet delivered. Current status: ${orderData.status}. Feedback can only be submitted for delivered orders.`);
      }
    } catch (err) {
      console.error('Error loading order:', err);
      setError('Failed to load order details. Please try again.');
    } finally {
      setOrderLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Double-check order status before submission
    if (order && order.status !== 'Delivered') {
      alert('Feedback can only be submitted for delivered orders.');
      return;
    }
    
    setLoading(true);

    try {
      const result = await submitFeedback(orderId, feedback);
      setSentiment(result.sentiment);
      setSubmitted(true);
    } catch (error) {
      const errorMessage = error.message || 'Failed to submit feedback. Please try again.';
      alert(errorMessage);
      console.error('Feedback error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <div className="bg-white p-8 rounded-lg shadow-lg">
          <div className="text-6xl mb-4">✓</div>
          <h2 className="text-3xl font-bold mb-4">Thank You!</h2>
          <p className="text-gray-600 mb-4">Your feedback has been submitted successfully.</p>
          {sentiment && (
            <div className="mb-6">
              <p className="text-sm text-gray-600 mb-2">Sentiment Analysis:</p>
              <div className="flex justify-center">
                <SentimentTag sentiment={sentiment} />
              </div>
            </div>
          )}
          <button
            onClick={() => navigate('/')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (orderLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading order details...</div>
      </div>
    );
  }

  if (error || (order && order.status !== 'Delivered')) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20">
        <div className="bg-white p-8 rounded-lg shadow-lg text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-4">Cannot Submit Feedback</h2>
          <p className="text-gray-600 mb-6">
            {error || `This order is not yet delivered. Current status: ${order?.status || 'Unknown'}. Feedback can only be submitted for delivered orders.`}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/my-orders')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition"
            >
              Back to My Orders
            </button>
            {order && (
              <button
                onClick={() => navigate(`/order-tracking/${orderId}`)}
                className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 transition"
              >
                View Order Details
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <button
        onClick={() => navigate('/my-orders')}
        className="text-blue-600 hover:underline mb-6 flex items-center gap-2"
      >
        ← Back to My Orders
      </button>

      <h1 className="text-3xl font-bold mb-8">Order Feedback</h1>

      <div className="bg-white p-6 rounded-lg shadow">
        <div className="mb-6">
          <p className="text-gray-600">
            Order ID: <span className="font-bold">{orderId}</span>
          </p>
          {order && (
            <p className="text-sm text-green-600 mt-2">
              ✓ Order Status: {order.status} - Ready for feedback
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block font-semibold mb-2 text-lg">
              How was your experience with this order?
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              required
              rows="6"
              placeholder="Share your thoughts about the product quality, delivery experience, or any suggestions..."
              className="w-full border rounded-lg px-4 py-3 resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition font-semibold"
          >
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default FeedbackPage;