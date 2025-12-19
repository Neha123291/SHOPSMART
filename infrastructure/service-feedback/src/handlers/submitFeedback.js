const { v4: uuidv4 } = require("uuid");
const { ComprehendClient, DetectSentimentCommand } = require("@aws-sdk/client-comprehend");
const { createFeedback } = require("../lib/feedback");
const { getOrderById } = require("../lib/orders");
const { withAuth } = require("../lib/auth");
const res = require("../lib/responses");

const comprehendClient = new ComprehendClient({ region: process.env.AWS_REGION || "us-east-1" });

/**
 * POST /feedback
 * Customer-only endpoint
 * Only allowed for own delivered orders
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const { userId, role } = event.authUser;

      // Only customers can submit feedback
      if (role !== "customer") {
        return res.forbidden("Only customers can submit feedback");
      }

      const body = JSON.parse(event.body || "{}");
      const { orderId, feedback: feedbackText, rating } = body;

      // Validation
      if (!orderId) {
        return res.badRequest("orderId is required");
      }

      if (!feedbackText || feedbackText.trim().length === 0) {
        return res.badRequest("feedback text is required");
      }

      // Verify order exists and belongs to user
      const order = await getOrderById(orderId);
      if (!order) {
        return res.notFound("Order not found");
      }

      // Verify ownership
      if (order.userId !== userId) {
        return res.forbidden("You can only submit feedback for your own orders");
      }

      // Verify order is delivered (case-insensitive check)
      if (order.status?.toLowerCase() !== "delivered") {
        return res.badRequest("Feedback can only be submitted for delivered orders. Current order status: " + (order.status || "unknown"));
      }

      const now = new Date().toISOString();
      const trimmedFeedback = feedbackText.trim();

      // Sentiment Analysis using Amazon Comprehend
      let sentiment = "UNKNOWN";
      let sentimentScore = {
        Positive: 0.0,
        Negative: 0.0,
        Neutral: 0.0,
        Mixed: 0.0
      };
      const languageCode = "en";

      // Only analyze if feedback text is at least 3 characters
      if (trimmedFeedback.length >= 3) {
        try {
          const comprehendParams = {
            Text: trimmedFeedback,
            LanguageCode: languageCode
          };

          const command = new DetectSentimentCommand(comprehendParams);
          const comprehendResult = await comprehendClient.send(command);

          if (comprehendResult.Sentiment) {
            sentiment = comprehendResult.Sentiment.toUpperCase(); // POSITIVE, NEGATIVE, NEUTRAL, MIXED
            sentimentScore = {
              Positive: comprehendResult.SentimentScore?.Positive || 0.0,
              Negative: comprehendResult.SentimentScore?.Negative || 0.0,
              Neutral: comprehendResult.SentimentScore?.Neutral || 0.0,
              Mixed: comprehendResult.SentimentScore?.Mixed || 0.0
            };
          } else {
            console.warn("Comprehend returned no sentiment. Result:", JSON.stringify(comprehendResult));
          }
        } catch (comprehendError) {
          console.error("Comprehend sentiment analysis error:", comprehendError);
          console.error("Error details:", JSON.stringify(comprehendError, Object.getOwnPropertyNames(comprehendError)));
          // Don't fail feedback creation if Comprehend fails
          // Keep sentiment as "UNKNOWN" and continue
        }
      }

      const feedback = {
        feedbackId: uuidv4(),
        orderId,
        userId,
        feedback: trimmedFeedback,
        rating: rating !== undefined ? parseInt(rating) : null,
        sentiment,
        sentimentScore,
        languageCode,
        sentimentUpdatedAt: now,
        createdAt: now,
        updatedAt: now,
      };

      await createFeedback(feedback);

      return res.created({
        message: "Feedback submitted successfully",
        feedback,
        sentiment: feedback.sentiment, // Include in response for frontend
      });
    } catch (err) {
      console.error("Submit feedback error:", err);
      if (err.message && err.message.includes("ConditionExpression")) {
        return res.conflict("Feedback already exists");
      }
      return res.serverError(err);
    }
  },
  { requiredRole: "customer" }
);

