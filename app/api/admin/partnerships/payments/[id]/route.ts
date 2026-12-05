import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import mongoose from 'mongoose';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import Partnership from '@/utilis/models/Partnership';
import PartnershipPayment from '@/utilis/models/PartnershipPayment';

// PATCH: void a payment recorded by mistake (it's kept, never deleted)
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { id } = await context.params;
    const { reason } = await req.json();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: 'Payment not found.' }, { status: 404 });
    }
    if (!String(reason ?? '').trim()) {
      return NextResponse.json(
        { message: 'Please give a reason for voiding this payment.' },
        { status: 400 }
      );
    }

    const payment = await PartnershipPayment.findOneAndUpdate(
      { _id: id, status: 'confirmed' },
      {
        status: 'voided',
        voidedBy: session.user.id,
        voidedAt: new Date(),
        voidReason: String(reason).trim(),
      },
      { returnDocument: 'after' }
    );

    if (!payment) {
      return NextResponse.json({ message: 'Payment not found or already voided.' }, { status: 404 });
    }

    // If this completed a one-time partnership, reopen it
    await Partnership.updateOne(
      { _id: payment.partnershipId, frequency: 'one-time', status: 'completed' },
      { status: 'active', endedAt: null }
    );

    return NextResponse.json({ message: 'Payment voided.', payment }, { status: 200 });
  } catch (error) {
    console.error('Error voiding payment:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}