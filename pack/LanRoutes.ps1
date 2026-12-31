# Embedded in the launcher. Inputs are generated from the local adapter, never
# passed through from the phone or the browser. The UAC prompt can take time,
# so recheck the selected network before making either change.
$ErrorActionPreference = 'Stop'
$env:PSModulePath = Join-Path $PSHOME 'Modules'
$nic = Get-NetAdapter -Physical -InterfaceIndex $idx
$local = Get-NetIPAddress -InterfaceIndex $idx -AddressFamily IPv4 -IPAddress $ip
$profiles = @(Get-NetConnectionProfile -InterfaceIndex $idx)
if (!$nic -or $nic.Status -ne 'Up' -or $profiles.Count -ne 1 -or $profiles[0].NetworkCategory -ne 'Private' -or
    !$local -or $local.AddressState -ne 'Preferred' -or $local.PrefixLength -ne $bits -or $bits -lt 20 -or $bits -gt 29) { exit 11 }

# Never overwrite another route. If a pair cannot be installed and verified as
# a unit, remove only rows just created by this request.
$stores = @('ActiveStore')
if ($persist) { $stores += 'PersistentStore' }
foreach ($store in @('PersistentStore','ActiveStore')) {
    if (Get-NetRoute -PolicyStore $store | Where-Object DestinationPrefix -In $parts) { exit 12 }
}
$options = @{InterfaceIndex=$idx; NextHop='0.0.0.0'; RouteMetric=256; Publish='No'}
if (!$persist) { $options.PolicyStore = 'ActiveStore' }
$added = @()
try {
    foreach ($part in $parts) {
        New-NetRoute -DestinationPrefix $part @options | Out-Null
        $added += $part
    }
    foreach ($part in $parts) {
        foreach ($store in $stores) {
            if (!(Get-NetRoute -InterfaceIndex $idx -DestinationPrefix $part -NextHop '0.0.0.0' -PolicyStore $store)) {
                throw 'Missing route'
            }
        }
    }
    foreach ($sample in $samples) {
        $best = Find-NetRoute -LocalIPAddress $ip -RemoteIPAddress $sample | Where-Object DestinationPrefix
        if ($best.InterfaceIndex -ne $idx -or $best.NextHop -ne '0.0.0.0') { throw 'No direct route' }
    }
} catch {
    foreach ($part in $added) {
        foreach ($store in $stores) {
            Remove-NetRoute -InterfaceIndex $idx -DestinationPrefix $part -NextHop '0.0.0.0' -PolicyStore $store -Confirm:$false -ErrorAction SilentlyContinue
        }
    }
    exit 13
}
exit 0
