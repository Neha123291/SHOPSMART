import React from 'react';

function SentimentTag({ sentiment }) {
  const colors = {
    POSITIVE: 'bg-green-100 text-green-800 border-green-300',
    NEUTRAL: 'bg-gray-100 text-gray-800 border-gray-300',
    NEGATIVE: 'bg-red-100 text-red-800 border-red-300',
  };

  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-sm font-semibold border ${
        colors[sentiment] || colors.NEUTRAL
      }`}
    >
      {sentiment}
    </span>
  );
}

export default SentimentTag;