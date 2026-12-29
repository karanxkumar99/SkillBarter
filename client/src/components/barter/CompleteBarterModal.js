"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Star } from "lucide-react";
import Modal from "@/components/ui/Modal";

export default function CompleteBarterModal({
  open,
  onClose,
  partnerName,
  barterMode,
  onConfirm,
  submitting = false,
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRating(5);
    setHoverRating(0);
    setComment("");
    setConfirmed(false);
  }, [open]);

  const activeStar = hoverRating || rating;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm({ rating, comment: comment.trim() });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Complete Barter & Rate Student"
      description={`Mark your skill exchange with ${partnerName} as completed and update their Trust Score.`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-ochre-200 bg-ochre-50 px-4 py-3 text-xs text-ochre-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Completing this barter locks the session checklist
            {barterMode === "CREDIT_BASED"
              ? " and transfers Skill Credits on the backend ledger."
              : " and records this Direct Swap in both profiles."}
          </p>
        </div>

        <div>
          <span className="label">Rate {partnerName}</span>
          <div className="flex items-center gap-2 pt-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                className="rounded-lg p-1.5 transition-transform hover:scale-110"
                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              >
                <Star
                  className={`h-7 w-7 ${
                    star <= activeStar
                      ? "fill-ochre-600 text-ochre-600"
                      : "text-line-strong"
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 font-mono text-sm font-semibold text-ink">
              {rating}.0 / 5.0
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="review-comment" className="label">
            Written Feedback
          </label>
          <textarea
            id="review-comment"
            rows={3}
            className="input resize-none"
            placeholder="How clear, punctual, and helpful were the sessions?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>

        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink-secondary">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-1 h-4 w-4 rounded border-line-strong text-forest-600 focus:ring-forest-500"
          />
          <span>
            I confirm that our agreed sessions are finished and I am ready to
            complete this barter.
          </span>
        </label>

        <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
          <button type="button" onClick={onClose} className="btn-secondary">
            Not Yet
          </button>
          <button
            type="submit"
            disabled={!confirmed || submitting}
            className="btn-primary"
          >
            {submitting ? "Submitting…" : "Submit Review & Complete"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
