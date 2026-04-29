'use client';
import React, { useCallback, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";

//we create the context for the socket connection, this will allow us to access the socket connection from any component in our application without having to pass it down through props.
//  We will use this context to provide the socket connection to our components and to listen for events from the server.

// IMessage represents a single chat message with sender identification.
// The frontend uses `senderId` to compare against its own socket ID and decide
// whether to show the bubble on the RIGHT (me) or LEFT (others) side.
export interface IMessage {
    message: string;   // the actual text content
    senderId: string;  // socket ID of the sender — used for left/right bubble logic
    timestamp: string; // ISO timestamp for display
}

interface Isocketcontext {
    sendMessage: (message: string) => any; //this is the function that we will use to send messages to the server, it takes a message as a parameter and returns any value, we will implement this function later when we initialize the socket connection.
    receivedMessages: IMessage[]; //this is the array of messages that we will receive from the server, we will update this array every time we receive a message from the server, this will allow us to display the messages in our application.
    socketId: string | null; // our own socket ID — exposed so components can check `senderId === socketId` to detect MY messages
}

const SocketContext = React.createContext<Isocketcontext | null>(null);

//interface for the props types , where we will define the type for the children prop, which will be of type React.ReactNode, this will allow us to pass any valid React element as a child to the provider.
interface SocketProviderProps {
    children: React.ReactNode;
}

//custom hook to use the socket context, this will allow us to easily access the socket context from any component in our application, we will use this hook to get the sendMessage function from the context and to send messages to the server.
export const useSocket = () => {
    const state = React.useContext(SocketContext);
    if (!state) {
        throw new Error("useSocket must be used within a SocketProvider");
    }

    return state;
}


//and here we create the provider for the socket connection, this will allow us to wrap our application with the provider and provide the socket connection to all of our components.
//  We will use this provider to initialize the socket connection and to listen for events from the server.
export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {

    const [socket, setsocket] = useState<Socket | null>(null); //this is the state that we will use to store the socket connection, we will initialize this state when we connect to the server.  
    const [receivedMessages, setReceivedMessages] = useState<IMessage[]>([]); //this is the state that we will use to store the messages that we receive from the server, we will update this array every time we receive a message from the server, this will allow us to display the messages in our application.
    const [socketId, setSocketId] = useState<string | null>(null); // stores our own socket ID once connected, used to distinguish MY messages from OTHERS' messages


    const sendMessage: Isocketcontext["sendMessage"] = useCallback((message: string) => {
        //this is where we will implement the logic to send messages to the server, we will use the socket connection to emit an event to the server with the message as a parameter.
        console.log(`Sending message: ${message}`);


        if (socket) {
            socket.emit("event:message", { message: message }); //this is where we emit the event to the server, we will use the emit method from the socket connection to send the message to the server, we will emit an event called `event:message` and pass the message as a parameter to the event, this will allow us to send the message to the server when the user submits a message.
        }


    }, [socket])

    const receivedMessage = useCallback((message: string) => {
        console.log("message from the server", message);
        // Parse the structured JSON payload {message, senderId, timestamp} from the server.
        // Previously this was { messages: string } but now we store the full IMessage object
        // so the frontend can use `senderId` to decide which side to render the bubble on.
        const parsed = JSON.parse(message) as IMessage;
        setReceivedMessages(prev => [...prev, parsed]); //this is where we will update the messages state with the new message that we received from the server, we append the full IMessage object so we retain sender info for left/right bubble rendering in the UI.
    }, [])

    useEffect(() => {

        //this will trigger the connection to the server which is in the server file, where we have the socket server running on http://localhost:8000
        const _socket: Socket = io("http://localhost:8000"); //this is where we will initialize the socket connection, we will use the io function from the socket.

        // Capture our own socket ID once the connection is established.
        // This ID is stored in state and exposed via context so the page component can compare
        // `msg.senderId === socketId` to decide left (others) vs right (me) chat bubble.
        _socket.on("connect", () => {
            setSocketId(_socket.id ?? null);
            console.log("Connected with socket ID:", _socket.id);
        });

        _socket.on("event:message", receivedMessage); //this the message that comes from the redis channel `socket-messages` that we subscribe to in the server file, we will listen for this event and log the message to the console, this will allow us to see the messages that are being sent from the server to the client in real-time.

        setsocket(_socket); //we set the socket connection to the state so that we can use it in our components to send messages to the server.

        return () => {
            _socket?.off("event:message", receivedMessage); //this is where we will remove the event listener for the `event:message` event when the component unmounts, we will use the off method from the socket connection to remove the event listener for the `event:message` event, this will help us to prevent any memory leaks in our application.

            _socket.disconnect(); //this is where we will clean up the socket connection when the component unmounts, we will use the disconnect method from the socket connection to close the connection to the server.

            setSocketId(null); // clear socket ID on disconnect
            setsocket(null); //we set the socket state to null to indicate that there is no active socket connection, this will help us to prevent any attempts to send messages to the server when there is no active connection.
        }
    }, [receivedMessage])

    return (
        // We pass socketId alongside sendMessage and receivedMessages so any component
        // can check `msg.senderId === socketId` to determine MY vs OTHERS' messages.
        <SocketContext.Provider value={{ sendMessage, receivedMessages, socketId }}>
            {children}
        </SocketContext.Provider>
    )
}
