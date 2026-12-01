const { PrismaClient } = require("../src/generated/client");
const prisma = new PrismaClient();

async function updateBatch() {
  const batch = await prisma.payoutBatch.findFirst({ where: { batchNumber: "BATCH-202611-001" } });
  if (batch) {
    const res = await prisma.attendanceLog.updateMany({
      where: { contractorId: batch.contractorId },
      data: { payoutBatchId: batch.id }
    });
    console.log("Updated attendance logs with payoutBatchId:", res.count);
  }
}

updateBatch().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
