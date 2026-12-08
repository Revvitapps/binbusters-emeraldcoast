import Link from "next/link";
import { CalendarCheck } from "lucide-react";

/**
 * "Book now": the quick path for people who already know what they want.
 * It skips the price steps and opens /book straight on Jarrett's Jobber request form,
 * so the booking lands in Jobber like every other one.
 */
export function QuickBook({ id }: { id?: string }) {
  return (
    <div id={id} className="quick-book card">
      <div className="quick-book-copy">
        <p className="quick-book-title">
          <CalendarCheck aria-hidden size={20} /> Already know what you want?
        </p>
        <p className="muted">
          Skip the questions and go straight to the booking form. It goes onto Jarrett&apos;s schedule in Jobber, and he
          confirms your first clean by text or email.
        </p>
      </div>
      <div className="quick-book-form">
        <Link className="btn" href="/book?go=form" data-event="book_start">
          Book now
        </Link>
      </div>
    </div>
  );
}
