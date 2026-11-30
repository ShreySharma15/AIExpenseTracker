import { NextResponse } from "next/server";

// Temporary owner-approved clean-start maintenance. Restore the accepted proxy
// immediately after the guarded transaction. No database/provider call runs here.
export function proxy() {
  return new NextResponse("ExpenseTracker is briefly unavailable for scheduled maintenance. Please retry shortly.", {
    status: 503,
    headers: {
      "Cache-Control": "private, no-store",
      "Retry-After": "120",
      "X-Expense-Maintenance": "clean-start",
    },
  });
}

export const config = { matcher: ["/", "/login", "/transactions/:path*", "/people/:path*", "/api/:path*"] };
