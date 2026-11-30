'use strict';

const net = require('node:net');
const tls = require('node:tls');

const env = require('../../config/env');

function smtpConfigurado() {
    return Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
}

function construirHtmlRecuperacion({ nombre, resetUrl }) {
    const nombreSeguro = String(nombre || 'emprendedor').replace(/[<>]/g, '');
    return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:Inter,Arial,sans-serif;color:#0F172A;">
  <div style="max-width:540px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:14px;overflow:hidden;">
    <div style="background:#064E3B;color:#FFFFFF;padding:20px 24px;">
      <strong style="font-size:18px;">Impulsa Ipiales</strong>
      <div style="font-size:12px;color:#A7F3D0;margin-top:4px;">Recuperación segura de contraseña</div>
    </div>
    <div style="padding:24px;line-height:1.6;font-size:14px;">
      <p style="margin-top:0;">Hola <strong>${nombreSeguro}</strong>,</p>
      <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en <strong>Impulsa Ipiales</strong>.</p>
      <p style="text-align:center;margin:24px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:12px 24px;background:#047857;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:700;">
          Restablecer mi contraseña
        </a>
      </p>
      <p style="font-size:13px;color:#475569;">Este enlace expirará en <strong>20 minutos</strong> y solo puede utilizarse una vez. Si no solicitaste este cambio, puedes ignorar este correo.</p>
      <p style="font-size:12px;color:#64748B;word-break:break-all;">Enlace directo: ${resetUrl}</p>
    </div>
  </div>
</body>
</html>`;
}

function enviarPorSmtpNativo({ to, subject, html }) {
    return new Promise((resolve, reject) => {
        const { host, port, secure, user, pass, from } = env.smtp;
        const fromAddr = (from.match(/<([^>]+)>/) || [, from])[1].trim();
        let socket = secure
            ? tls.connect({ host, port, servername: host, timeout: 10000 })
            : net.connect({ host, port, timeout: 10000 });

        let buffer = '';
        let paso = 'GREETING';
        let finalizado = false;

        const cerrarConError = (err) => {
            if (finalizado) return;
            finalizado = true;
            socket.destroy();
            reject(err);
        };

        const enviar = (linea) => {
            socket.write(`${linea}\r\n`);
        };

        const manejarRespuesta = (codigo, texto) => {
            if (codigo >= 400) {
                return cerrarConError(new Error(`SMTP ${codigo}: ${texto.trim()}`));
            }

            switch (paso) {
                case 'GREETING':
                    paso = secure ? 'EHLO_TLS' : 'EHLO';
                    enviar('EHLO impulsa-ipiales.local');
                    break;
                case 'EHLO':
                    if (/STARTTLS/i.test(texto)) {
                        paso = 'STARTTLS';
                        enviar('STARTTLS');
                    } else {
                        paso = 'AUTH';
                        enviar('AUTH LOGIN');
                    }
                    break;
                case 'STARTTLS': {
                    const plain = socket;
                    plain.removeAllListeners('data');
                    socket = tls.connect({ socket: plain, servername: host });
                    registrarListeners(socket);
                    paso = 'EHLO_TLS';
                    enviar('EHLO impulsa-ipiales.local');
                    break;
                }
                case 'EHLO_TLS':
                    paso = 'AUTH';
                    enviar('AUTH LOGIN');
                    break;
                case 'AUTH':
                    paso = 'AUTH_USER';
                    enviar(Buffer.from(user, 'utf8').toString('base64'));
                    break;
                case 'AUTH_USER':
                    paso = 'AUTH_PASS';
                    enviar(Buffer.from(pass, 'utf8').toString('base64'));
                    break;
                case 'AUTH_PASS':
                    paso = 'MAIL_FROM';
                    enviar(`MAIL FROM:<${fromAddr}>`);
                    break;
                case 'MAIL_FROM':
                    paso = 'RCPT_TO';
                    enviar(`RCPT TO:<${to}>`);
                    break;
                case 'RCPT_TO':
                    paso = 'DATA';
                    enviar('DATA');
                    break;
                case 'DATA': {
                    paso = 'BODY';
                    const cuerpoBase64 = Buffer.from(html, 'utf8').toString('base64');
                    const mensaje = [
                        `From: ${from}`,
                        `To: <${to}>`,
                        `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
                        'MIME-Version: 1.0',
                        'Content-Type: text/html; charset=UTF-8',
                        'Content-Transfer-Encoding: base64',
                        '',
                        cuerpoBase64.replace(/.{1,76}/g, '$&\r\n'),
                        '.',
                    ].join('\r\n');
                    enviar(mensaje);
                    break;
                }
                case 'BODY':
                    paso = 'QUIT';
                    enviar('QUIT');
                    if (!finalizado) {
                        finalizado = true;
                        socket.end();
                        resolve(true);
                    }
                    break;
                default:
                    break;
            }
        };

        const onData = (chunk) => {
            buffer += chunk.toString('utf8');
            const lineas = buffer.split(/\r?\n/);
            buffer = lineas.pop() || '';

            let acumulado = '';
            for (const linea of lineas) {
                acumulado += `${linea}\n`;
                const match = /^(\d{3})([ -])/.exec(linea);
                if (match && match[2] === ' ') {
                    const codigo = Number(match[1]);
                    const respuesta = acumulado;
                    acumulado = '';
                    manejarRespuesta(codigo, respuesta);
                }
            }
        };

        const registrarListeners = (s) => {
            s.on('data', onData);
            s.on('error', cerrarConError);
            s.on('timeout', () => cerrarConError(new Error('Tiempo de espera agotado conectando con SMTP')));
        };

        registrarListeners(socket);
    });
}

async function enviarCorreoRecuperacion({ correo, nombre, resetUrl }) {
    if (!smtpConfigurado()) {
        return { enviadoPorCorreo: false };
    }

    const subject = 'Restablece tu contraseña en Impulsa Ipiales';
    const html = construirHtmlRecuperacion({ nombre, resetUrl });

    try {
        await enviarPorSmtpNativo({ to: correo, subject, html });
        return { enviadoPorCorreo: true };
    } catch (error) {
        console.error('[Auth-SMTP] No fue posible enviar correo de recuperación:', error.message);
        return { enviadoPorCorreo: false };
    }
}

module.exports = {
    smtpConfigurado,
    enviarCorreoRecuperacion,
};
