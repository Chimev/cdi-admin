import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import User from '@/utilis/models/User';
import Branch from '@/utilis/models/Branch';

// PATCH: move a member to another branch
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { id } = await context.params;
    const { branchId } = await req.json();

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(branchId)) {
      return NextResponse.json({ message: 'Invalid member or branch.' }, { status: 400 });
    }

    const branch = await Branch.findOne({ _id: branchId, isActive: true }).select('name');
    if (!branch) {
      return NextResponse.json({ message: 'Please choose an active branch.' }, { status: 400 });
    }

    // TODO (partnerships): end the member's active partnership in the old branch here

    const member = await User.findOneAndUpdate(
      { _id: id, role: 'user' },
      { branchId: branch._id },
      { returnDocument: 'after' }
    )
      .select('firstName lastName email branchId createdAt')
      .populate('branchId', 'name');

    if (!member) {
      return NextResponse.json({ message: 'Member not found.' }, { status: 404 });
    }

    return NextResponse.json(
      { message: `${member.firstName} moved to ${branch.name}.`, member },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error changing member branch:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}