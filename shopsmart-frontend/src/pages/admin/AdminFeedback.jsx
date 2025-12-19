import React, { useState, useEffect } from 'react';
import { fetchFeedback } from '../../services/api';
import SentimentTag from '../../components/SentimentTag';

function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    loadFeedback();
  }, []);

  const loadFeedback = async () => {
    try {
      const data = await fetchFeedback();
      
      // Parse feedback response - handle both array and object responses
      let feedbackArray = [];
      if (Array.isArray(data)) {
        feedbackArray = data;
      } else if (data && typeof data === 'object') {
        feedbackArray = data.feedback || data.items || [];
      }
      
      // Sort by most recent first
      const sorted = feedbackArray.sort((a, b) => {
        const dateA = new Date(a?.createdAt || 0);
        const dateB = new Date(b?.createdAt || 0);
        return dateB - dateA;
      });
      
      setFeedback(sorted);
    } catch (error) {
      console.error('Error loading feedback:', error);
      setFeedback([]);
    } finally {
      setLoading(false);
    }
  };

  const mapSentiment = (s) => (s === 'MIXED' ? 'NEUTRAL' : s);

  const filteredFeedback = filter === 'ALL'
    ? feedback
    : feedback.filter(f => mapSentiment(f.sentiment) === filter);

  const stats = {
    total: feedback.length,
    positive: feedback.filter(f => mapSentiment(f.sentiment) === 'POSITIVE').length,
    neutral: feedback.filter(f => mapSentiment(f.sentiment) === 'NEUTRAL').length,
    negative: feedback.filter(f => mapSentiment(f.sentiment) === 'NEGATIVE').length
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-xl">Loading feedback...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Customer Feedback & Sentiment Analysis</h1>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-1">Total Feedback</p>
          <p className="text-3xl font-bold">{stats.total}</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-1">Positive</p>
          <p className="text-3xl font-bold text-green-600">{stats.positive}</p>
          <p className="text-xs text-gray-500 mt-1">
            {stats.total > 0 ? Math.round((stats.positive / stats.total) * 100) : 0}%
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-1">Neutral</p>
          <p className="text-3xl font-bold text-gray-600">{stats.neutral}</p>
          <p className="text-xs text-gray-500 mt-1">
            {stats.total > 0 ? Math.round((stats.neutral / stats.total) * 100) : 0}%
          </p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <p className="text-sm text-gray-600 mb-1">Negative</p>
          <p className="text-3xl font-bold text-red-600">{stats.negative}</p>
          <p className="text-xs text-gray-500 mt-1">
            {stats.total > 0 ? Math.round((stats.negative / stats.total) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <label className="font-semibold mr-4">Filter by Sentiment:</label>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="ALL">All Feedback</option>
          <option value="POSITIVE">Positive</option>
          <option value="NEUTRAL">Neutral</option>
          <option value="NEGATIVE">Negative</option>
        </select>
        <span className="ml-4 text-gray-600">
          Showing {filteredFeedback.length} of {feedback.length} feedback
        </span>
      </div>

      {/* Feedback List */}
      <div className="space-y-4">
        {filteredFeedback.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow">
            No feedback found for this filter.
          </div>
        ) : (
          filteredFeedback.map(item => (
            <div key={item.feedbackId} className="bg-white p-6 rounded-lg shadow">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="font-bold text-lg">Order #{item.orderId}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(item.createdAt).toLocaleDateString()} at{' '}
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </p>
                </div>
                <SentimentTag sentiment={item.sentiment} />
              </div>
              <div className="border-t pt-4">
                <p className="text-gray-700 leading-relaxed">{item.feedback}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default AdminFeedback;