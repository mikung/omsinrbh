const mysql = require('mysql2/promise');

async function test() {
  try {
    const connection = await mysql.createConnection({
      host: '10.10.1.1', // fake
      user: 'fake',
      charset: 'tis620'
    });
    console.log("Success");
  } catch (err) {
    console.log(err.message);
  }
}
test();
