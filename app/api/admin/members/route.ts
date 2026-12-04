import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import User from '@/utilis/models/User';
import '@/utilis/models/Branch'; // registers the Branch model for populate

// GET: members, with search, branch filter and pagination
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();

    const { searchParams } = new URL(req.url);
    const search = (searchParams.get('search') || '').trim();
    const branch = searchParams.get('branch') || ''; // a branch id, "none", or empty for all
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = 20;

    const query: any = { role: 'user' };

    if (search) {
      // Escape special characters so a search like "a+b" doesn't break the regex
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { firstName: { $regex: safe, $options: 'i' } },
        { lastName: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }

    if (branch === 'none') {
      query.branchId = null;
    } else if (mongoose.Types.ObjectId.isValid(branch)) {
      query.branchId = branch;
    }

    const [members, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('firstName lastName email branchId createdAt')
        .populate('branchId', 'name')
        .lean(),
      User.countDocuments(query),
    ]);

    return NextResponse.json(
      {
        members,
        pagination: {
          total,
          page,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching members:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}