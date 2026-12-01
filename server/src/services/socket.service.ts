import { Server as SocketIOServer, Socket } from 'socket.io';
import prisma from '../config/prisma';

let ioInstance: SocketIOServer | null = null;

export function initSocketServer(server: any) {
  const io = new SocketIOServer(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  ioInstance = io;

  io.on('connection', (socket: Socket) => {
    // 1. Join user personal room for targeted alerts (wages, attendance approval)
    socket.on('user:join', (data: { userId: string }) => {
      if (data?.userId) {
        socket.join(`user:${data.userId}`);
      }
    });

    // 2. Join contractor room for site events
    socket.on('contractor:join', (data: { contractorId: string }) => {
      if (data?.contractorId) {
        socket.join(`contractor:${data.contractorId}`);
      }
    });

    // 3. Grievance Ticket Chat Room
    socket.on('grievance:join', (data: { ticketId: string }) => {
      if (data?.ticketId) {
        socket.join(`grievance:${data.ticketId}`);
      }
    });

    socket.on('grievance:send', async (data: { ticketId: string; senderId: string; senderRole: string; message: string }) => {
      try {
        const { ticketId, senderId, senderRole, message } = data;
        const saved = await prisma.grievanceMessage.create({
          data: {
            ticketId,
            senderId,
            senderRole,
            message,
          },
          include: { sender: true },
        });

        io.to(`grievance:${ticketId}`).emit('grievance:message', saved);
      } catch (err) {
        console.error('Socket grievance error:', err);
      }
    });

    socket.on('disconnect', () => {
      // Clean up
    });
  });

  return io;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}
