import { PrismaService } from '../prisma/prisma.service';
import { todayIST } from './pricing';

/** The best discount running today for a service (offers don't add up). 0 if none. */
export async function activeDiscount(prisma: PrismaService, serviceId: string): Promise<number> {
  const today = todayIST();
  const best = await prisma.offer.findFirst({
    where: { serviceId, type: 'OFFER', startsOn: { lte: today }, endsOn: { gte: today } },
    orderBy: { percentOff: 'desc' },
  });
  return best?.percentOff ?? 0;
}