#!/usr/bin/env bash
# A line of so many megabits a second for one browser, on Linux: it lives in a network of its own, behind one interface that lets no more through (tc), whatever host, protocol or helper asks. All that is under way shares it
# fairly, as at home; nothing is read ahead. No door stands between the browser and CloudFront.
#   scripts/look/thinline.sh 3 scripts/look/thinline.mjs http://localhost:3199 out   (the site runs on this machine, port 3199)
set -euo pipefail
rate=$1; shift; up=$(ip route show default | awk '{print $5; exit}')
sudo ip netns del thin 2>/dev/null || true
sudo ip netns add thin; sudo ip link add thin0 type veth peer name thin1; sudo ip link set thin1 netns thin
sudo ip addr add 10.77.0.1/24 dev thin0; sudo ip link set thin0 up
sudo ip netns exec thin ip addr add 10.77.0.2/24 dev thin1; sudo ip netns exec thin ip link set thin1 up; sudo ip netns exec thin ip link set lo up; sudo ip netns exec thin ip route add default via 10.77.0.1
sudo sysctl -qw net.ipv4.ip_forward=1; sudo iptables -t nat -A POSTROUTING -s 10.77.0.0/24 -o "$up" -j MASQUERADE; sudo iptables -I FORWARD -i thin0 -j ACCEPT; sudo iptables -I FORWARD -o thin0 -j ACCEPT
# an address that still comes up a second later is a new network to Chrome, which then breaks off every page (ERR_NETWORK_CHANGED): the live museum was never opened in the first run
sudo ip netns exec thin sysctl -qw net.ipv6.conf.all.disable_ipv6=1 net.ipv6.conf.default.disable_ipv6=1; sleep 5
sudo mkdir -p /etc/netns/thin; printf 'nameserver 1.1.1.1\nnameserver 8.8.8.8\n' | sudo tee /etc/netns/thin/resolv.conf > /dev/null
# large packets put together by the card would pass the gate in lumps
sudo ethtool -K thin0 tso off gso off gro off > /dev/null 2>&1 || true
sudo tc qdisc add dev thin0 root handle 1: htb default 1; sudo tc class add dev thin0 parent 1: classid 1:1 htb rate "${rate}mbit" ceil "${rate}mbit" burst 16k; sudo tc qdisc add dev thin0 parent 1:1 fq_codel
sudo ip netns exec thin tc qdisc add dev thin1 root netem delay 40ms
sudo -E ip netns exec thin sudo -E -u "$(id -un)" env "PATH=$PATH" LINE="$rate" node "$@"
