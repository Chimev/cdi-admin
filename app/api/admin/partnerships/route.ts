import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import Partnership from '@/utilis/models/Partnership';
import PartnershipPayment from '@/utilis/models/PartnershipPayment';
import '@/utilis/models/User'; // registers the User model for populate

// GET: active partners of a branch, and whether each has paid for a month
// ?branch=<id>&month=2026-12
export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();

    const { searchParams } = new URL(req.url);
    const branch = searchParams.get('branch') || '';
    const month = searchParams.get('month') || '';

    if (!mongoose.Types.ObjectId.isValid(branch)) {
      return NextResponse.json({ message: 'Please choose a branch.' }, { status: 400 });
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return NextResponse.json({ message: 'Invalid month.' }, { status: 400 });
    }

    // Partners who had started by this month
    const partnerships: any[] = await Partnership.find({
      branchId: branch,
      status: 'active',
      startMonth: { $lte: month },
    })
      .populate('userId', 'firstName lastName email')
      .sort({ createdAt: 1 })
      .lean();

    const payments: any[] = await PartnershipPayment.find({
      partnershipId: { $in: partnerships.map((p) => p._id) },
      month,
      status: 'confirmed',
    }).lean();

    // Look up each partnership's payment for this month
    const paidMap = new Map(payments.map((pay) => [pay.partnershipId.toString(), pay]));

    const partners = partnerships.map((p) => {
      const payment = paidMap.get(p._id.toString());
      return {
        _id: p._id.toString(),
        member: p.userId
          ? {
              _id: p.userId._id.toString(),
              name: `${p.userId.firstName} ${p.userId.lastName}`,
              email: p.userId.email,
            }
          : null,
        categoryName: p.categoryName,
        amount: p.amount,
        frequency: p.frequency,
        startMonth: p.startMonth,
        payment: payment
          ? {
              _id: payment._id.toString(),
              amount: payment.amount,
              note: payment.note,
              createdAt: payment.createdAt,
            }
          : null,
      };
    });

    const expected = partners.reduce((sum, p) => sum + p.amount, 0);
    const received = partners.reduce((sum, p) => sum + (p.payment ? p.payment.amount : 0), 0);

    return NextResponse.json(
      {
        partners,
        summary: {
          totalPartners: partners.length,
          paidCount: partners.filter((p) => p.payment).length,
          expected,
          received,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching partnerships:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}