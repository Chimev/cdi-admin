import { connectToDB } from "@/utilis/connectToDb";
import Branch from "@/utilis/models/Branch";
import { jsonResponse } from "@/utilis/mobileAuth";

// Public: the sign-up screen needs this before the user has a token
export async function GET() {
  try {
    await connectToDB();

    const branches = await Branch.find({ isActive: true })
      .sort({ name: 1 })
      .select("name location")
      .lean();

    const items = branches.map((b: any) => ({
      _id: b._id.toString(),
      name: b.name,
      location: b.location,
    }));

    return jsonResponse(true, "Branches fetched successfully.", items);
  } catch (error) {
    console.error("Mobile branches error:", error);
    return jsonResponse(false, "Something went wrong. Please try again.", null, 500);
  }
}