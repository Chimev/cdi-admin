import { NextRequest } from "next/server";
import { connectToDB } from "@/utilis/connectToDb";
import Partnership from "@/utilis/models/Partnership";
import PartnershipPayment from "@/utilis/models/PartnershipPayment";
import { getMobileUser, jsonResponse } from "@/utilis/mobileAuth";
import { getDateString } from "@/utilis/sfdAccess";

// GET: the member's active partnership, this month's status and payment history
export async function GET(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    await connectToDB();

    const currentMonth = getDateString(null).slice(0, 7); // Lagos time, e.g. "2026-12"

    const partnership: any = await Partnership.findOne({
      userId: user._id,
      status: "active",
    })
      .select("categoryId categoryName amount frequency status startMonth createdAt")
      .lean();

    // No active partnership: check for a one-time one finished in the last 30 days
    if (!partnership) {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const completed: any = await Partnership.findOne({
        userId: user._id,
        status: "completed",
        endedAt: { $gte: since },
      })
        .sort({ endedAt: -1 })
        .select("categoryName amount endedAt")
        .lean();

      return jsonResponse(true, "No active partnership.", completed
        ? {
            partnership: null,
            recentlyCompleted: {
              categoryName: completed.categoryName,
              amount: completed.amount,
              endedAt: completed.endedAt,
            },
          }
        : null);
    }

    const payments: any[] = await PartnershipPayment.find({
      partnershipId: partnership._id,
      status: "confirmed",
    })
      .sort({ month: -1 })
      .limit(12)
      .select("amount month createdAt")
      .lean();

    return jsonResponse(true, "Partnership fetched successfully.", {
      partnership: {
        _id: partnership._id.toString(),
        categoryId: partnership.categoryId.toString(),
        categoryName: partnership.categoryName,
        amount: partnership.amount,
        frequency: partnership.frequency,
        status: partnership.status,
        startMonth: partnership.startMonth,
        createdAt: partnership.createdAt,
      },
      currentMonth,
      paidThisMonth: payments.some((p) => p.month === currentMonth),
      payments: payments.map((p) => ({
        _id: p._id.toString(),
        amount: p.amount,
        month: p.month,
        paidAt: p.createdAt,
      })),
      recentlyCompleted: null,
    });
  } catch (error) {
    console.error("Mobile my partnership error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}

// PATCH: cancel the active partnership (the record is kept, never deleted)
export async function PATCH(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    const body = await req.json();
    if (body.status !== "cancelled") {
      return jsonResponse(false, "Invalid request.", null, 400);
    }

    await connectToDB();

    const partnership = await Partnership.findOneAndUpdate(
      { userId: user._id, status: "active" },
      { status: "cancelled", endedAt: new Date() },
      { returnDocument: "after" }
    );

    if (!partnership) {
      return jsonResponse(false, "You don't have an active partnership.", null, 404);
    }

    return jsonResponse(true, "Your partnership has been cancelled.", null);
  } catch (error) {
    console.error("Mobile cancel partnership error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}