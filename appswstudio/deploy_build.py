import paramiko, os

host = '194.164.164.78'
user = 'root'
password = 'cwtC7sJe'

ssh = paramiko.SSHClient()
ssh.set_missing_host_key_policy(paramiko.AutoAddPolicy())
ssh.connect(host, username=user, password=password)

sftp = ssh.open_sftp()

local_build = os.path.join(os.path.dirname(__file__), 'frontend', 'build')
remote_base = '/var/www/specialwash/public_html'

for root, dirs, files in os.walk(local_build):
    rel = os.path.relpath(root, local_build).replace(os.sep, '/')
    remote_dir = remote_base if rel == '.' else f'{remote_base}/{rel}'
    try:
        sftp.stat(remote_dir)
    except FileNotFoundError:
        sftp.mkdir(remote_dir)
    for f in files:
        local_path = os.path.join(root, f)
        remote_path = f'{remote_dir}/{f}'
        sftp.put(local_path, remote_path)

sftp.close()
ssh.close()
print('Deploy done')
