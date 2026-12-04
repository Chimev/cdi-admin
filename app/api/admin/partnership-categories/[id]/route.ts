import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import PartnershipCategory from '@/utilis/models/PartnershipCategory';
import '@/utilis/models/Branch'; // registers the Branch model for populate

function parseAmount(value: any): number | null | 'invalid' {
  if (value === '' || value === null || value === undefined) return null;
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1) return 'invalid';
  return amount;
}

// PATCH: update a category (name, description, amounts, or active/inactive)
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'Category not found.' }, { status: 404 });
    }

    const { name, description, monthlyAmount, oneTimeAmount, isActive } = await req.json();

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

    // The branch is not editable: a category always stays with the branch it was made for
    const category = await PartnershipCategory.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        description: description?.trim() || '',
        monthlyAmount: monthly,
        oneTimeAmount: oneTime,
        isActive: isActive !== false,
      },
      { returnDocument: 'after' }
    ).populate('branchId', 'name');

    if (!category) {
      return NextResponse.json({ message: 'Category not found.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Category updated!', category }, { status: 200 });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json(
        { message: 'This branch already has a category with that name.' },
        { status: 409 }
      );
    }
    console.error('Error updating partnership category:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}