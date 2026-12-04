import { NextRequest } from "next/server";
import { connectToDB } from "@/utilis/connectToDb";
import Partnership from "@/utilis/models/Partnership";
import { getMobileUser, jsonResponse } from "@/utilis/mobileAuth";

// GET: the member's active partnership (or null)
export async function GET(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    await connectToDB();

    const partnership: any = await Partnership.findOne({
      userId: user._id,
      status: "active",
    })
      .select("categoryId categoryName amount frequency status startMonth createdAt")
      .lean();

    if (!partnership) {
      return jsonResponse(true, "No active partnership.", null);
    }

    return jsonResponse(true, "Partnership fetched successfully.", {
      _id: partnership._id.toString(),
      categoryId: partnership.categoryId.toString(),
      categoryName: partnership.categoryName,
      amount: partnership.amount,
      frequency: partnership.frequency,
      status: partnership.status,
      startMonth: partnership.startMonth,
      createdAt: partnership.createdAt,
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