#!/bin/bash
set -euo pipefail

repo=/opt/autosec-packages
package_dir=$(mktemp -d)
mkdir -p "$repo" "$package_dir/DEBIAN" "$package_dir/usr/share/autosec-lab"
cp /home/student/mesures.csv "$package_dir/usr/share/autosec-lab/mesures.csv"
cat > "$package_dir/DEBIAN/control" <<'EOF'
Package: autosec-lab-data
Version: 1.0
Architecture: all
Maintainer: AutoSec Academy
Description: Mesures synthétiques pour l'atelier AutoSec Academy
EOF

package=autosec-lab-data_1.0_all.deb
dpkg-deb --build --root-owner-group "$package_dir" "$repo/$package"
{
  dpkg-deb --field "$repo/$package"
  printf 'Filename: ./%s\nSize: %s\nSHA256: %s\n\n' "$package" \
    "$(stat -c%s "$repo/$package")" "$(sha256sum "$repo/$package" | cut -d' ' -f1)"
} > "$repo/Packages"
gzip -n -c "$repo/Packages" > "$repo/Packages.gz"

mkdir -p /etc/apt/autosec-disabled
shopt -s nullglob
for source in /etc/apt/sources.list /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do
  if [ -f "$source" ]; then mv "$source" /etc/apt/autosec-disabled/; fi
done
printf 'deb [trusted=yes] file:/opt/autosec-packages ./\n' > /etc/apt/sources.list.d/autosec-local.list

systemctl mask systemd-networkd-wait-online.service
systemctl daemon-reload
systemctl enable --now autosec-python.service
systemctl restart serial-getty@ttyS0.service
