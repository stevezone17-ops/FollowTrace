import ssl

# Include operating-system trust roots while retaining hostname and chain checks.
TLS_CONTEXT = ssl.create_default_context()
