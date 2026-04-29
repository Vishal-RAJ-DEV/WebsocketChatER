import { Server } from "socket.io";
import { Redis } from "ioredis";

const pub = new Redis({
    host: "localhost",
    port: 6379,
    username: "default", // Replace with your Redis username if needed
    password: "mypassword", // Replace with your Redis password if needed

});
const sub = new Redis({
    host: "localhost",
    port: 6379,
    username: "default", // Replace with your Redis username if needed
    password: "mypassword", // Replace with your Redis password if needed
});

export class SocketService {
    private _io: Server;

    constructor() {
        this._io = new Server({
            //we will allow all origins to connect to our socket server, this is not recommended for production but it is fine for development purposes, we will use the cors option from the socket.io library to allow all origins to connect to our server.
            cors: {
                allowedHeaders: ["*"],
                origin: "*",
            }
        });
        console.log("Socket.IO server initialized.");
        sub.subscribe("socket-messages"); //this is how we subscribe to a Redis channel `socket_messages` to listen for messages published to that channel
    }

    public initListeners() {
        const io = this._io;
        console.log("Initializing Socket.IO listeners...");

        io.on("connect", async (socket) => { //this is the event when a client connects to the server `socket` is the client that just connected
            console.log(`Client connected: ${socket.id}`);

            socket.on("event:message", async ({ message }: { message: string }) => { //this is when the client sends a message to the server, we listen for the event `event:message` and log the message along with the client's socket ID
                console.log(`Received message from ${socket.id}: ${message}`);

                // We publish a clean structured JSON payload to Redis so the frontend can identify
                // who sent the message (senderId) and display it on the correct side (left/right).
                const payload = JSON.stringify({
                    message,
                    senderId: socket.id,           // unique socket ID of the sender
                    timestamp: new Date().toISOString(), // ISO timestamp for display
                });

                await pub.publish("socket-messages", payload); //this is how we publish a message to the Redis channel `socket-messages`, we now include senderId and timestamp as structured JSON so the frontend can distinguish between MY messages and OTHERS' messages
            });

        });
        // Listen for messages published to the Redis channel `socket-messages` and broadcast them to all connected clients
        sub.on("message", (channel, message) => {
            console.log(`Received message from Redis channel ${channel}: ${message}`);
            if (channel === "socket-messages") {
                // Parse the structured payload from Redis and re-emit it as-is to all clients.
                // The frontend uses `senderId` to decide left (others) vs right (me) bubble.
                const parsed = JSON.parse(message) as {
                    message: string;
                    senderId: string;
                    timestamp: string;
                };
                io.emit("event:message", JSON.stringify(parsed)); //this is how we broadcast a message to all connected clients using Socket.IO, we emit an event `event:message` with the structured payload {message, senderId, timestamp} so the frontend can render chat bubbles correctly
            }
        });


    }

    get io() {
        return this._io;
    }
}
