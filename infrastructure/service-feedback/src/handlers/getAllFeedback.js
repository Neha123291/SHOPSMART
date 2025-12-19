const { getAllFeedback, getFeedbackByUserId } = require("../lib/feedback");
const { withAuth } = require("../lib/auth");
const res = require("../lib/responses");

/**
 * GET /feedback
 * Admin: returns all feedback
 * Customer: returns only their own feedback
 */
exports.handler = withAuth(
  async (event) => {
    try {
      const { userId, role } = event.authUser;
      
      let feedback;
      if (role === "admin") {
        feedback = await getAllFeedback();
      } else if (role === "customer") {
        feedback = await getFeedbackByUserId(userId);
      } else {
        console.error(`Invalid role: ${role}`);
        return res.forbidden("Invalid role");
      }
      
      const response = {
        feedback,
        count: feedback.length,
      };
      
      return res.ok(response);
    } catch (err) {
      console.error("Get all feedback error:", err);
      console.error("Error stack:", err.stack);
      return res.serverError(err);
    }
  }
);

