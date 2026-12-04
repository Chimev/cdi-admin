import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { connectToDB } from '@/utilis/connectToDb';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth';
import Branch from '@/utilis/models/Branch';
import { toWhatsAppNumber } from '@/utilis/phone';

// GET: all branches for the dashboard
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const branches = await Branch.find({}).sort({ name: 1 });

    return NextResponse.json({ branches }, { status: 200 });
  } catch (error) {
    console.error('Error fetching branches:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// POST: create a branch
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== 'admin') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    await connectToDB();
    const { name, location, partnershipAccount, whatsapp } = await req.json();

    if (!name?.trim()) {
      return NextResponse.json({ message: 'Branch name is required.' }, { status: 400 });
    }

    const accountNumber = partnershipAccount?.accountNumber?.trim() || '';
    if (accountNumber && !/^\d{10}$/.test(accountNumber)) {
      return NextResponse.json({ message: 'Account number must be 10 digits.' }, { status: 400 });
    }

    // Convert 0907... / +234907... to 234907... for WhatsApp links
    let whatsappNumber = '';
    if (whatsapp?.trim()) {
      const formatted = toWhatsAppNumber(whatsapp);
      if (!formatted) {
        return NextResponse.json(
          { message: 'Enter a valid Nigerian WhatsApp number, e.g. 09078608642.' },
          { status: 400 }
        );
      }
      whatsappNumber = formatted;
    }

    const branch = await Branch.create({
      name: name.trim(),
      location: location?.trim() || '',
      partnershipAccount: {
        bankName: partnershipAccount?.bankName?.trim() || '',
        accountName: partnershipAccount?.accountName?.trim() || '',
        accountNumber,
      },
      whatsapp: whatsappNumber,
    });

    return NextResponse.json({ message: 'Branch created!', branch }, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json({ message: 'A branch with this name already exists.' }, { status: 409 });
    }
    console.error('Error creating branch:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}