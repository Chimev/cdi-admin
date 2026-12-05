import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import Partnership from '@/utilis/models/Partnership';
import PartnershipPayment from '@/utilis/models/PartnershipPayment';
import { sendPushToUsers } from '@/utilis/push';

// "2026-12" -> "December 2026"
const monthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
};

// POST: record a confirmed payment for one month
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { partnershipId, month, note } = await req.json();

    if (!mongoose.Types.ObjectId.isValid(partnershipId)) {
      return NextResponse.json({ message: 'Invalid partnership.' }, { status: 400 });
    }
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month || '')) {
      return NextResponse.json({ message: 'Invalid month.' }, { status: 400 });
    }

    const partnership = await Partnership.findOne({ _id: partnershipId, status: 'active' });
    if (!partnership) {
      return NextResponse.json({ message: 'This partnership is not active.' }, { status: 404 });
    }

    if (month < partnership.startMonth) {
      return NextResponse.json(
        { message: 'This member was not a partner yet in that month.' },
        { status: 400 }
      );
    }

    const payment = await PartnershipPayment.create({
      partnershipId: partnership._id,
      userId: partnership.userId,
      branchId: partnership.branchId,
      categoryName: partnership.categoryName,
      amount: partnership.amount,
      month,
      note: String(note ?? '').trim(),
      recordedBy: session.user.id,
    });

    // A one-time partnership is finished once it's paid
    if (partnership.frequency === 'one-time') {
      partnership.status = 'completed';
      partnership.endedAt = new Date();
      await partnership.save();
    }

    // Let the member know their payment was received (never blocks the admin)
    try {
      const amountText = `₦${partnership.amount.toLocaleString('en-US')}`;
      await sendPushToUsers([partnership.userId.toString()], {
        title: 'Partnership payment received',
        body:
          partnership.frequency === 'monthly'
            ? `Your ${monthLabel(month)} ${partnership.categoryName} payment of ${amountText} has been received. Thank you!`
            : `Your ${partnership.categoryName} payment of ${amountText} has been received. Thank you!`,
        data: { type: 'partnership' },
      });
    } catch (error) {
      console.error('Payment confirmation push error:', error);
    }

    return NextResponse.json({ message: 'Payment recorded.', payment }, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json(
        { message: 'This month is already marked as paid.' },
        { status: 409 }
      );
    }
    console.error('Error recording payment:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}