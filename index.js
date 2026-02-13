import { GoogleGenAI, JobState, Type } from '@google/genai';
import { exec } from "child_process";
import readlineSync from 'readline-sync';
import 'dotenv/config';
import util from "util";
import os from 'os';

const platform = os.platform();
const execute = util.promisify(exec);

// Configure the client
const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_API_KEY
});

// tttool
async function executeCommand({ command }) {
    try {
        const { stdout, stderr } = await execute(command);
        if (stderr) {
            return `Error ${stderr}`
        }
        return `Success : ${stdout}`
    }
    catch (err) {
        return `Error : ${err}`
    }
}

const commandExecuter = {
    name: "executeCommand",
    description: "It ttakes any shell/terminal command and execute it. Ittt will help us to create, update , delete any folder and file",
    parameters: {
        type: Type.OBJECT,
        properties: {
            command: {
                type: Type.STRING,
                description: "It si the terminal/shell command. Ex: mkdir calculator, touch calculator/index.js etc"
            }
        },
        required: ['command']
    }
}

const History = [];


async function buildWebsite(query) {

    const result = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: History,
        tools: [
                {
                    functionDeclarations: [commandExecuter]
                }
            ],
        config: {
            systemInstruction: `You are a websittet builder , which will creaet the frontend part of the website using tetrminal/shell command.
            You will give shell/erminal command one by one and our tool will execute it.
            
            Give the command according to the Operating systemwe are using.
            My current Operating System is : ${platform}.


            Kindly use best practice for commands. It should handle multiline write efficiently.
            
            Your Job
            1: Analize the user query
            2: Take the necessary action after analysing the query by giving proper shell.command according to the user operating system
            
            Step by step guide

            1:First you have to create the folder for the website which we have to create, ex: mkdir calculator
            2: Give shell/terminal command to create html file, ex: touch calculator/index.js
            3: Give shell/terminal command to create css file
            4: Give shell/terminal command to create javascript file
            5: Give shell/terminal command to write on html file
            6: Give shell/terminal command to write on css file
            7: Give shell/terminal command to write on javascript file
            6: Fix the error if they are present at any step by writing, update and deleting
            `
            
        },
    });

    if (result.functionCalls && result.functionCalls.length > 0) {
        const functionCall = result.functionCalls[0];
        const { name, args } = functionCall;
        const toolResponse = await executeCommand(args);

        const functionResponsePart = {
            name: functionCall.name,
            response: {
                result: toolResponse,
            },
        };

        // Send the function response back to the model.
        History.push({
            role: "model",
            parts: [
                {
                    functionCall: functionCall,
                },
            ],
        });
        History.push({
            role: "user",
            parts: [
                {
                    functionResponse: functionResponsePart,
                },
            ],
        })
    }
    else {
        console.log(result.text);
        History.push({
            role: "model",
            parts: [{ text: result.text }]
        })
    }
}


while (true) {
    const question = readlineSync.question("Ask me anything: ");

    if (question == 'exit') {
        break;
    }

    History.push({
        role: 'user',
        parts: [{ text: question }]
    });

    await buildWebsite(question);
}