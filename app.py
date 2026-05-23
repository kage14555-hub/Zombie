processes = {}
next_pid = 2001


def create_parent():
    
    global next_pid
    pid = next_pid
    next_pid += 1
    processes[pid] = {"pid": pid, "ppid": 1, "name": f"Parent_{pid}", "status": "Running"}
    print(f"[CREATE] Parent PID={pid}")
    return processes[pid]


def fork_child(ppid):

    global next_pid
    parent = processes.get(ppid)
    if not parent or parent["status"] != "Running":
        print(f"[ERROR]  PID {ppid} is not a running process.")
        return None
    pid = next_pid
    next_pid += 1
    processes[pid] = {"pid": pid, "ppid": ppid, "name": f"Child_{pid}", "status": "Running"}
    print(f"[FORK]   Child PID={pid} from Parent PID={ppid}")
    return processes[pid]


def kill(pid):

    p = processes.get(pid)
    if not p:
        print(f"[ERROR]  PID {pid} not found.")
        return

    parent = processes.get(p["ppid"])
    if p["ppid"] != 1 and parent and parent["status"] == "Running":
        # Parent alive → zombie; waits until parent calls wait()
        p["status"] = "Zombie"
        print(f"[ZOMBIE] PID={pid} is now defunct (parent PID={p['ppid']} hasn't called wait).")
    else:
        del processes[pid]
        print(f"[KILL]   PID={pid} removed.")
        # Orphan any children
        for child in processes.values():
            if child["ppid"] == pid and child["status"] == "Running":
                child["ppid"] = 1
                child["status"] = "Orphan"
                print(f"[ORPHAN] PID={child['pid']} re-parented to init (PID 1).")


def reap_zombies():

    zombies = [pid for pid, p in processes.items() if p["status"] == "Zombie"]
    for pid in zombies:
        del processes[pid]
        print(f"[REAP]   Zombie PID={pid} reaped.")
    if not zombies:
        print("[REAP]   No zombies to reap.")


def reset():
    global processes, next_pid
    processes = {}
    next_pid = 2001
    print("[RESET]  Process table cleared.")


def show():
    print(f"\n{'PID':<8} {'PPID':<10} {'NAME':<18} STATUS")
    print("-" * 48)
    if not processes:
        print("  (empty)")
    for p in processes.values():
        ppid = f"{p['ppid']} (init)" if p["ppid"] == 1 else str(p["ppid"])
        print(f"{p['pid']:<8} {ppid:<10} {p['name']:<18} {p['status']}")
    print()


# Demo
if __name__ == "__main__":
    print("=== Fork / Zombie / Orphan Demo ===\n")

    p1 = create_parent()
    c1 = fork_child(p1["pid"])
    c2 = fork_child(p1["pid"])
    show()

    print("-- Kill c1 while p1 alive → Zombie --")
    kill(c1["pid"])
    show()

    print("-- Kill p1 while c2 alive → c2 becomes Orphan --")
    kill(p1["pid"])
    show()

    print("-- Reap zombies --")
    reap_zombies()
    show()