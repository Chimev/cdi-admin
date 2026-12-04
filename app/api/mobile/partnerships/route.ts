import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectToDB } from "@/utilis/connectToDb";
import Partnership from "@/utilis/models/Partnership";
import PartnershipCategory from "@/utilis/models/PartnershipCategory";
import { getMobileUser, jsonResponse } from "@/utilis/mobileAuth";
import { getDateString } from "@/utilis/sfdAccess";

export async function POST(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    if (!user.branchId) {
      return jsonResponse(false, "Please choose your branch first.", null, 400);
    }

    const body = await req.json();
    const categoryId = String(body.categoryId ?? "");
    const frequency = body.frequency === "one-time" ? "one-time" : "monthly";

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return jsonResponse(false, "Please choose a partnership category.", null, 400);
    }

    await connectToDB();

    // Must be an active category in the member's own branch
    const category: any = await PartnershipCategory.findOne({
      _id: categoryId,
      branchId: user.branchId,
      isActive: true,
    }).lean();

    if (!category) {
      return jsonResponse(false, "This partnership is not available.", null, 404);
    }

    const amount = frequency === "monthly" ? category.monthlyAmount : category.oneTimeAmount;
    if (!amount) {
      return jsonResponse(
        false,
        `${category.name} is not offered as a ${frequency} partnership.`,
        null,
        400
      );
    }

    const existing = await Partnership.exists({ userId: user._id, status: "active" });
    if (existing) {
      return jsonResponse(
        false,
        "You already have an active partnership. Cancel it first to join another.",
        null,
        409
      );
    }

    const partnership = await Partnership.create({
      userId: user._id,
      branchId: user.branchId,
      categoryId: category._id,
      categoryName: category.name,
      amount,
      frequency,
      startMonth: getDateString(null).slice(0, 7), // "2026-12"
    });

    return jsonResponse(true, `You're now a ${category.name} partner. Thank you!`, partnership, 201);
  } catch (error: any) {
    // Two joins at the same moment: the database index stops the second one
    if (error.code === 11000) {
      return jsonResponse(false, "You already have an active partnership.", null, 409);
    }
    console.error("Mobile join partnership error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}