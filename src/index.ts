import { Context, Hono } from 'hono';
import { cors } from 'hono/cors';
import { closeOpenedTickets, interactionsEndpoint, monthlyReport, registerCommandsRoute } from './routes';

export interface DiscordWorkerContextBindings {
	DISCORD_BOT_TOKEN: string;
	DISCORD_APPLICATION_ID: string;
	DISCORD_PUBLIC_KEY: string;
	GUILD_ID: string;
	DB: KVNamespace;
}

export type DiscordWorkerContext = Context<{
	Bindings: DiscordWorkerContextBindings;
}>;

export interface DiscordWorkerHonoContext {
	Bindings: DiscordWorkerContextBindings;
}

const app = new Hono<DiscordWorkerHonoContext>();

app.use(cors());

app.get('/', CTX => {
	return CTX.text('Working Properly');
});

// Register Commands Route
app.route('/registerCommands', registerCommandsRoute);

// Interactions Endpoint
app.post('/interactions', interactionsEndpoint);

// Close Opened Tickets Route
app.get('/closeOpenedTickets', closeOpenedTickets);

// Monthly Report Route
app.get('/monthlyReport', monthlyReport);

export default app;
