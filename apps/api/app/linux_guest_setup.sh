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
{
  printf 'Origin: AutoSec Academy\nLabel: Atelier Linux\nDate: %s\nSHA256:\n' "$(LC_ALL=C date -Ru)"
  for index in Packages Packages.gz; do
    printf ' %s %s %s\n' "$(sha256sum "$repo/$index" | cut -d' ' -f1)" \
      "$(stat -c%s "$repo/$index")" "$index"
  done
} > "$repo/Release"

mkdir -p /etc/apt/autosec-disabled
shopt -s nullglob
for source in /etc/apt/sources.list /etc/apt/sources.list.d/*.list /etc/apt/sources.list.d/*.sources; do
  if [ -f "$source" ]; then mv "$source" /etc/apt/autosec-disabled/; fi
done
printf 'deb [trusted=yes] file:/opt/autosec-packages ./\n' > /etc/apt/sources.list.d/autosec-local.list
printf 'Acquire::Languages "none";\n' > /etc/apt/apt.conf.d/90autosec-local

systemctl mask systemd-networkd-wait-online.service
systemctl mask --now serial-getty@ttyS0.service
chgrp dialout /dev/ttyS0
chmod 0660 /dev/ttyS0
systemctl daemon-reload
systemctl enable --now autosec-terminal.service autosec-python.service
