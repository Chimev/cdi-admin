import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectToDB } from "@/utilis/connectToDb";
import User from "@/utilis/models/User";
import Branch from "@/utilis/models/Branch";
import { formatUser, getMobileUser, jsonResponse } from "@/utilis/mobileAuth";

export async function PATCH(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    const body = await req.json();
    const branchId = String(body.branchId ?? "");

    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return jsonResponse(false, "Please choose your branch.", null, 400);
    }

    await connectToDB();

    const branch = await Branch.findOne({ _id: branchId, isActive: true }).select("_id");
    if (!branch) {
      return jsonResponse(false, "Please choose a valid branch.", null, 400);
    }

    const updated = await User.findByIdAndUpdate(
      user._id,
      { branchId: branch._id },
      { returnDocument: "after" }
    );

    return jsonResponse(true, "Branch saved.", formatUser(updated));
  } catch (error) {
    console.error("Mobile set branch error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}