import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import Branch from '@/utilis/models/Branch';
import PartnershipCategory from '@/utilis/models/PartnershipCategory';

// Turns "", null or undefined into null, and a valid amount into a whole number
function parseAmount(value: any): number | null | 'invalid' {
  if (value === '' || value === null || value === undefined) return null;
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1) return 'invalid';
  return amount;
}

// GET: categories, optionally for one branch
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();

    const { searchParams } = new URL(req.url);
    const branch = searchParams.get('branch') || '';

    const query: any = {};
    if (mongoose.Types.ObjectId.isValid(branch)) {
      query.branchId = branch;
    }

    const categories = await PartnershipCategory.find(query)
      .sort({ createdAt: 1 })
      .populate('branchId', 'name')
      .lean();

    return NextResponse.json({ categories }, { status: 200 });
  } catch (error) {
    console.error('Error fetching partnership categories:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// POST: create a category for a branch
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { branchId, name, description, monthlyAmount, oneTimeAmount } = await req.json();

    if (!mongoose.Types.ObjectId.isValid(branchId)) {
      return NextResponse.json({ message: 'Please choose a branch.' }, { status: 400 });
    }

    if (!name?.trim()) {
      return NextResponse.json({ message: 'Category name is required.' }, { status: 400 });
    }

    const monthly = parseAmount(monthlyAmount);
    const oneTime = parseAmount(oneTimeAmount);

    if (monthly === 'invalid' || oneTime === 'invalid') {
      return NextResponse.json(
        { message: 'Amounts must be whole numbers greater than 0.' },
        { status: 400 }
      );
    }

    if (monthly === null && oneTime === null) {
      return NextResponse.json(
        { message: 'Enter a monthly amount, a one-time amount, or both.' },
        { status: 400 }
      );
    }

    const branch = await Branch.findById(branchId).select('_id');
    if (!branch) {
      return NextResponse.json({ message: 'Branch not found.' }, { status: 404 });
    }

    const category = await PartnershipCategory.create({
      branchId: branch._id,
      name: name.trim(),
      description: description?.trim() || '',
      monthlyAmount: monthly,
      oneTimeAmount: oneTime,
    });

    return NextResponse.json({ message: 'Category created!', category }, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json(
        { message: 'This branch already has a category with that name.' },
        { status: 409 }
      );
    }
    console.error('Error creating partnership category:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}