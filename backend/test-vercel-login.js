const https = require('https');

const data = JSON.stringify({
  email: 'admin@afrochinatrade.com',
  password: 'Admin123!@#'
});

const options = {
  hostname: 'afro-china-trade.vercel.app',
  port: 443,
  path: '/api/auth/login',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

console.log('🔍 Testing Vercel API login...\n');

const req = https.request(options, (res) => {
  let body = '';
  
  res.on('data', (chunk) => {
    body += chunk;
  });
  
  res.on('end', () => {
    console.log('Status Code:', res.statusCode);
    console.log('Response:', body);
    
    try {
      const json = JSON.parse(body);
      console.log('\n📋 Parsed Response:');
      console.log(JSON.stringify(json, null, 2));
    } catch (e) {
      console.log('\n❌ Could not parse response as JSON');
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Error:', error);
});

req.write(data);
req.end();
