import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, OnGatewayConnection, OnGatewayDisconnect,
  MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Comanda, EstadoComanda } from './comanda.entity';

/**
 * Gateway WebSocket para el sistema de comandas en tiempo real.
 *
 * Namespaces / rooms:
 *  - 'cocina'             → display de cocina, recibe nuevas comandas
 *  - 'comanda_{id}'       → mesero suscrito a actualizaciones de su comanda
 *  - 'dashboard'          → panel admin, recibe todo
 */
@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/comandas',
})
export class ComandasGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket) {
    console.log(`[WS] Cliente conectado: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`[WS] Cliente desconectado: ${client.id}`);
  }

  /** El cliente se une a una sala (cocina, dashboard, o comanda_<id>) */
  @SubscribeMessage('join')
  handleJoin(
    @MessageBody() room: string,
    @ConnectedSocket() client: Socket,
  ) {
    client.join(room);
    client.emit('joined', { room });
  }

  /** Notifica a cocina y dashboard cuando llega una nueva comanda */
  notificarNuevaComanda(comanda: Comanda) {
    this.server.to('cocina').emit('nueva_comanda', comanda);
    this.server.to('dashboard').emit('nueva_comanda', comanda);
  }

  /** Notifica al mesero y al dashboard cuando cambia el estado */
  notificarCambioEstado(comandaId: string, estado: EstadoComanda) {
    this.server
      .to(`comanda_${comandaId}`)
      .to('dashboard')
      .emit('estado_actualizado', { comandaId, estado });
  }
}
