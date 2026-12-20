import { createApp } from './app.js';
import { memoryRepository, mongoRepository } from './repositories/index.js';
import { seedDemo } from './services/seed.js';

async function main() {
  const demo=process.argv.includes('--demo');
  if (!demo && !process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Copy .env.example to .env, or run npm run demo.');
  const repo=demo?memoryRepository():await mongoRepository(process.env.MONGODB_URI);
  if (demo) await seedDemo(repo);
  const app=createApp(repo,{serveFrontend:true});
  const port=Number(process.env.PORT||4000);
  if (!Number.isInteger(port)||port<1||port>65535) throw new Error('PORT must be a valid TCP port.');
  // Local development by default. Do not expose this unauthenticated assessment app publicly.
  const server=app.listen(port,'127.0.0.1',()=>console.log(`OpsBridge API: http://127.0.0.1:${port} (${repo.mode} mode)`));
  server.on('error',async(err)=>{console.error(err.message);await repo.close?.();process.exit(1);});
  let stopping=false;
  const stop=()=>{if(stopping)return;stopping=true;server.close(async()=>{await repo.close?.();process.exit(0);});};
  process.on('SIGINT',stop);
  process.on('SIGTERM',stop);
}
main().catch(err=>{console.error('Startup failed:',err.message);process.exit(1);});
