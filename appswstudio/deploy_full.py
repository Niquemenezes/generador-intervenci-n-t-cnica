"""Deploy completo: git pull backend + upload frontend build + reiniciar Flask."""
import paramiko
import os
import sys

HOST = '194.164.164.78'
USER = 'root'
PASSWORD = 'cwtC7sJe'

def run(ssh, cmd):
    print(f"  $ {cmd}")
    stdin, stdout, stderr = ssh.exec_command(cmd)
    out = stdout.read().decode().strip()
    err = stderr.read().decode().strip()
    if out:
        print(f"    {out}")
    if err:
        print(f"    [err] {err}")
    return out

def sftp_upload_dir(sftp, local_dir, remote_dir):
    try:
        sftp.stat(remote_dir)
    except FileNotFoundError:
        sftp.mkdir(remote_dir)
    for item in os.listdir(local_dir):
        local_path = os.path.join(local_dir, item)
        remote_path = f"{remote_dir}/{item}"
        if os.path.isdir(local_path):
            sftp_upload_dir(sftp, local_path, remote_path)
        else:
            sftp.put(local_path, remote_path)

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(HOST, username=USER, password=PASSWORD, timeout=15)
print("Conectado al servidor.\n")

# 1. Git pull del backend
print("=== 1. Actualizando código del backend (git pull) ===")
run(ssh, "cd /root/specialwash && git pull origin main 2>&1 | tail -10")

# 2. Reiniciar Flask
print("\n=== 2. Reiniciando backend Flask ===")
run(ssh, "pkill -f 'python3 app.py' 2>/dev/null; sleep 1; echo 'killed'")
run(ssh, "cd /root/specialwash/backend && nohup /root/specialwash/backend/venv/bin/python3 app.py > /tmp/backend.log 2>&1 &")
run(ssh, "sleep 2 && curl -s http://localhost:5000/api/health | head -c 100 || echo 'health check pendiente'")

# 3. Upload frontend build
print("\n=== 3. Subiendo frontend build ===")
local_build = os.path.join(os.path.dirname(__file__), 'frontend', 'build')
remote_base = '/var/www/specialwash/public_html'

sftp = ssh.open_sftp()
count = 0
for root, dirs, files in os.walk(local_build):
    rel = os.path.relpath(root, local_build).replace(os.sep, '/')
    remote_dir = remote_base if rel == '.' else f'{remote_base}/{rel}'
    try:
        sftp.stat(remote_dir)
    except FileNotFoundError:
        sftp.mkdir(remote_dir)
    for f in files:
        sftp.put(os.path.join(root, f), f'{remote_dir}/{f}')
        count += 1
sftp.close()
print(f"  {count} archivos subidos a {remote_base}")

ssh.close()
print("\nDeploy completado.")
