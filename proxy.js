const http = require('http');
const https = require('https');

// 代理端口，固定不用改
const PORT = 8090;
// 火山引擎官方正确API地址
const TARGET_HOST = 'ark.cn-beijing.volces.com';
const TARGET_PATH = '/api/v3/chat/completions';

// 创建代理服务器
const proxyServer = http.createServer((req, res) => {
  // 处理浏览器跨域预检请求
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    });
    res.end();
    return;
  }

  // 只处理POST请求
  if (req.method !== 'POST') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('✅ 代理服务正常运行，请在前端页面发起POST请求');
    return;
  }

  // 收集前端发来的请求体
  let requestBody = '';
  req.on('data', chunk => { requestBody += chunk; });
  req.on('end', () => {
    // 转发请求到火山引擎
    const proxyRequest = https.request({
      host: TARGET_HOST,
      path: TARGET_PATH,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': req.headers.authorization || '',
        'Content-Length': Buffer.byteLength(requestBody),
        'Host': TARGET_HOST
      }
    }, (proxyResponse) => {
      // 收集火山引擎返回的结果
      let responseBody = '';
      proxyResponse.on('data', chunk => { responseBody += chunk; });
      proxyResponse.on('end', () => {
        // 把结果返回给前端，添加跨域头
        res.writeHead(proxyResponse.statusCode, {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
        });
        res.end(responseBody);
      });
    });

    // 处理请求错误
    proxyRequest.on('error', (err) => {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: '代理请求失败：' + err.message }));
    });

    // 发送请求体
    proxyRequest.write(requestBody);
    proxyRequest.end();
  });
});

// 启动代理
proxyServer.listen(PORT, () => {
  console.log('=============================================');
  console.log(`✅ 代理服务器已成功启动！`);
  console.log(`👉 代理地址：http://localhost:${PORT}`);
  console.log(`👉 请把app.js里的API_URL改成上面的地址`);
  console.log(`👉 此窗口请勿关闭，最小化即可`);
  console.log('=============================================');
});