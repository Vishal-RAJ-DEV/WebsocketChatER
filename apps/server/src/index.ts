import http from "http";
import { SocketService } from "./services/socketService.js";


async function init() {
    const httpServer = http.createServer();
    const socketService = new SocketService();

    const PORT = process.env.PORT || 8000;

    socketService.io.attach(httpServer);
    socketService.initListeners();
    
    httpServer.listen(PORT, () => {
        console.log(`HTTP Server is running on port http://localhost:${PORT}`);
    });

}

init().catch((error) => {
    console.error("Error initializing server:", error);
    process.exit(1);
});