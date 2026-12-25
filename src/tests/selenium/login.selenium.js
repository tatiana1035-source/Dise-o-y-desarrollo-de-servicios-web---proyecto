const { Builder, By, until } = require('selenium-webdriver');

// Caso 010: Inicio de sesión con credenciales válidas
async function testLoginValido() {
  console.log('\n--- CASO 010: Login con credenciales válidas ---');
  let driver = await new Builder().forBrowser('chrome').build();
  try {
    await driver.get('http://localhost:3000/login');

    await driver.findElement(By.id('email')).sendKeys('admin13@stocklogistic.com');
    await driver.findElement(By.id('password')).sendKeys('Totoro1567');
    await driver.findElement(By.css('.btn.btn-block')).click();

    await driver.sleep(2000);
    console.log('URL después del clic:', await driver.getCurrentUrl());

    await driver.wait(until.urlContains('/index'), 8000);
    console.log('✅ Login exitoso, redirigido correctamente');
  } catch (err) {
    console.error('❌ Prueba fallida:', err.message);
  } finally {
    await driver.sleep(2000);
    await driver.quit();
  }
}

// Caso 011: Inicio de sesión con credenciales inválidas
async function testLoginInvalido() {
  console.log('\n--- CASO 011: Login con credenciales inválidas ---');
  let driver = await new Builder().forBrowser('chrome').build();
  try {
    await driver.get('http://localhost:3000/login');

    await driver.findElement(By.id('email')).sendKeys('admin13@stocklogistic.com');
    await driver.findElement(By.id('password')).sendKeys('contraseñaIncorrecta123');
    await driver.findElement(By.css('.btn.btn-block')).click();

    await driver.wait(until.alertIsPresent(), 5000);
    const alert = await driver.switchTo().alert();
    const texto = await alert.getText();
    console.log('Mensaje del alert:', texto);
    await alert.accept();

    if (texto.includes('Credenciales incorrectas')) {
      console.log('✅ Correcto: el sistema rechazó el login y mostró el mensaje esperado');
    } else {
      console.log('❌ El sistema mostró un mensaje distinto al esperado:', texto);
    }
  } catch (err) {
    console.error('❌ Prueba fallida:', err.message);
  } finally {
    await driver.sleep(2000);
    await driver.quit();
  }
}

// Ejecutar ambas pruebas en orden
(async function ejecutarPruebas() {
  await testLoginValido();
  await testLoginInvalido();
  console.log('\n--- Pruebas finalizadas ---');
})();