import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import User from '@/utilis/models/User';
import Partnership from '@/utilis/models/Partnership';
import PartnershipPayment from '@/utilis/models/PartnershipPayment';
import '@/utilis/models/Branch'; // registers the Branch model for populate

// A date as "YYYY-MM" in Lagos time
const toLagosMonth = (date: Date) =>
  date.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' }).slice(0, 7);

// Every month from start to end, inclusive: "2026-10" → "2026-12" gives 3 months
const listMonths = (start: string, end: string) => {
  const months: string[] = [];
  let [y, m] = start.split('-').map(Number);
  const [endY, endM] = end.split('-').map(Number);

  while ((y < endY || (y === endY && m <= endM)) && months.length < 60) {
    months.push(`${y}-${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return months;
};

const adminName = (u: any) => (u ? `${u.firstName} ${u.lastName}` : null);

// GET: one member's overview and full partnership history
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { id } = await context.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'Member not found.' }, { status: 404 });
    }

    const member: any = await User.findOne({ _id: id, role: 'user' })
      .select('firstName lastName email branchId createdAt')
      .populate('branchId', 'name')
      .lean();

    if (!member) {
      return NextResponse.json({ message: 'Member not found.' }, { status: 404 });
    }

    // All partnerships ever (active, completed, cancelled), newest first
    const partnerships: any[] = await Partnership.find({ userId: member._id })
      .sort({ createdAt: -1 })
      .populate('branchId', 'name')
      .lean();

    // All their payments, including voided, with who recorded/voided them
    const payments: any[] = await PartnershipPayment.find({ userId: member._id })
      .sort({ month: -1, createdAt: -1 })
      .populate('recordedBy', 'firstName lastName')
      .populate('voidedBy', 'firstName lastName')
      .lean();

    const currentMonth = toLagosMonth(new Date());

    const history = partnerships.map((p) => {
      const own = payments.filter((pay) => pay.partnershipId.toString() === p._id.toString());
      const confirmed = own.filter((pay) => pay.status === 'confirmed');

      const formattedPayments = own.map((pay) => ({
        _id: pay._id.toString(),
        month: pay.month,
        amount: pay.amount,
        note: pay.note,
        status: pay.status,
        recordedAt: pay.createdAt,
        recordedBy: adminName(pay.recordedBy),
        voidedAt: pay.voidedAt,
        voidedBy: adminName(pay.voidedBy),
        voidReason: pay.voidReason,
      }));

      // Monthly: every month it was active, marked paid or unpaid
      let months: { month: string; paid: boolean; paymentId: string | null }[] = [];
      if (p.frequency === 'monthly') {
        const lastMonth = p.status === 'active' ? currentMonth : toLagosMonth(new Date(p.endedAt ?? p.updatedAt));
        months = listMonths(p.startMonth, lastMonth)
          .reverse() // newest first
          .map((month) => {
            const pay = confirmed.find((c) => c.month === month);
            return { month, paid: !!pay, paymentId: pay ? pay._id.toString() : null };
          });
      }

      return {
        _id: p._id.toString(),
        categoryName: p.categoryName,
        amount: p.amount,
        frequency: p.frequency,
        status: p.status,
        branchName: p.branchId?.name ?? null,
        startMonth: p.startMonth,
        joinedAt: p.createdAt,
        endedAt: p.endedAt,
        months,
        paidCount: confirmed.length,
        totalPaid: confirmed.reduce((sum, c) => sum + c.amount, 0),
        payments: formattedPayments,
      };
    });

    return NextResponse.json(
      {
        member: {
          _id: member._id.toString(),
          firstName: member.firstName,
          lastName: member.lastName,
          email: member.email,
          joinedAt: member.createdAt,
          branch: member.branchId
            ? { _id: member.branchId._id.toString(), name: member.branchId.name }
            : null,
        },
        currentPartnership: history.find((h) => h.status === 'active') ?? null,
        partnerships: history,
        totals: {
          totalPaid: history.reduce((sum, h) => sum + h.totalPaid, 0),
          paymentsCount: history.reduce((sum, h) => sum + h.paidCount, 0),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching member details:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}