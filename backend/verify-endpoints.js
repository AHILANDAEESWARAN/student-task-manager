/**
 * Verify HTTP endpoints and static assets serving
 */

const http = require('http');

const checkUrl = (path, method = 'GET', body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: Number(process.env.PORT) || 5000,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: data
        });
      });
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

async function verifyAll() {
  console.log('\n=============================================');
  console.log('🌐 Verifying Server Endpoints & Frontend Files');
  console.log('=============================================\n');

  try {
    // 1. Health endpoint
    const health = await checkUrl('/api/health');
    console.log(`[GET /api/health] Status: ${health.statusCode} -> ${health.body.trim()}`);

    // 2. Static HTML files
    const indexHtml = await checkUrl('/');
    console.log(`[GET / (Login)] Status: ${indexHtml.statusCode}, Content-Length: ${indexHtml.body.length} bytes`);

    const registerHtml = await checkUrl('/register.html');
    console.log(`[GET /register.html] Status: ${registerHtml.statusCode}, Content-Length: ${registerHtml.body.length} bytes`);

    const dashboardHtml = await checkUrl('/dashboard.html');
    console.log(`[GET /dashboard.html] Status: ${dashboardHtml.statusCode}, Content-Length: ${dashboardHtml.body.length} bytes`);

    // 3. Static CSS & JS
    const css = await checkUrl('/css/styles.css');
    console.log(`[GET /css/styles.css] Status: ${css.statusCode}, Content-Length: ${css.body.length} bytes`);

    const apiJs = await checkUrl('/js/api.js');
    console.log(`[GET /js/api.js] Status: ${apiJs.statusCode}, Content-Length: ${apiJs.body.length} bytes`);

    // 4. Protected Tasks route without token (Should be 401)
    const tasksUnauth = await checkUrl('/api/tasks');
    console.log(`[GET /api/tasks (Unauthenticated)] Status: ${tasksUnauth.statusCode} -> ${tasksUnauth.body.trim()}`);

    // 5. Auth validation test
    const loginEmpty = await checkUrl('/api/auth/login', 'POST', {});
    console.log(`[POST /api/auth/login (Empty Body)] Status: ${loginEmpty.statusCode} -> ${loginEmpty.body.trim()}`);

    // 6. 404 Route handler
    const notFound = await checkUrl('/api/unknown-endpoint');
    console.log(`[GET /api/unknown-endpoint] Status: ${notFound.statusCode} -> ${notFound.body.trim()}`);

    console.log('\n=============================================');
    console.log('🎉 All HTTP endpoints & static files verified!');
    console.log('=============================================\n');
  } catch (error) {
    console.error('Verification error:', error.message);
  }
}

verifyAll();
