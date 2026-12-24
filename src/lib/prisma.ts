import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const cached = globalForPrisma.prisma;
const hasLatestModels =
  cached &&
  "hrEmployee" in cached &&
  "officeItem" in cached &&
  "invProduct" in cached &&
  "invWarehouse" in cached &&
  "invTransferOrder" in cached &&
  "invReturnRma" in cached &&
  "csTicket" in cached;

export const prisma = hasLatestModels ? cached : new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;


