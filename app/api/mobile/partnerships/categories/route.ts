import { NextRequest } from "next/server";
import { connectToDB } from "@/utilis/connectToDb";
import Branch from "@/utilis/models/Branch";
import PartnershipCategory from "@/utilis/models/PartnershipCategory";
import { getMobileUser, jsonResponse } from "@/utilis/mobileAuth";

export async function GET(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) {
      return jsonResponse(false, "Unauthorized. Please sign in again.", null, 401);
    }

    if (!user.branchId) {
      return jsonResponse(false, "Please choose your branch first.", null, 400);
    }

    await connectToDB();

    const [branch, categories]: any[] = await Promise.all([
      Branch.findById(user.branchId).select("name partnershipAccount whatsapp").lean(),
      PartnershipCategory.find({ branchId: user.branchId, isActive: true })
        .sort({ createdAt: 1 })
        .select("name description monthlyAmount oneTimeAmount")
        .lean(),
    ]);

    if (!branch) {
      return jsonResponse(false, "Your branch could not be found.", null, 404);
    }

    return jsonResponse(true, "Partnership categories fetched successfully.", {
      branch: {
        _id: branch._id.toString(),
        name: branch.name,
        account: branch.partnershipAccount,
        whatsapp: branch.whatsapp,
      },
      categories: categories.map((c: any) => ({
        _id: c._id.toString(),
        name: c.name,
        description: c.description,
        monthlyAmount: c.monthlyAmount,
        oneTimeAmount: c.oneTimeAmount,
      })),
    });
  } catch (error) {
    console.error("Mobile partnership categories error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}