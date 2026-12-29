blocks = open("message.txt").read().split()
nibbles = []
for w in blocks:
    b = [int(c == "7") for c in w]
    err = ((b[0]^b[2]^b[4]^b[6])
           + 2*(b[1]^b[2]^b[5]^b[6])
           + 4*(b[3]^b[4]^b[5]^b[6]))
    if err:
        b[err-1] ^= 1
    nibbles.append(f"{b[2]}{b[4]}{b[5]}{b[6]}")
bits = "".join(nibbles)
data = bytes(int(bits[i:i+8], 2) for i in range(0, len(bits), 8))
key = b"mis7trails!"
print(bytes(x ^ key[i % len(key)] for i, x in enumerate(data)).decode())
