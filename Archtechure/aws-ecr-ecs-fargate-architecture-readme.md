# AWS Container Deployment --- ECR + ECS + Fargate

> **Practice environment:** `practice-cluster` · backend service ·
> public-IP access · no domain · no load balancer\
> **Region:** Your ECS cluster is in `ap-south-2` (Hyderabad), based on
> the console details shared earlier.\
> **Backend application port:** `4000`\
> **Important:** Replace example values with the live values shown in
> your AWS account. A Fargate task's public IP can change when the task
> is replaced.

------------------------------------------------------------------------

## 1. Your current architecture

This is the backend path you have deployed. Your frontend is a separate
deployment with its own ECR repository/image, task definition, ECS
service and running task.

``` mermaid
flowchart TB
    U["🌐 Browser / API client"]
    IP["Public IPv4 : TCP 4000"]
    IGW["Internet Gateway"]
    SG["Backend Security Group<br/>Inbound: TCP 4000 from your IP /32"]
    ENI["Fargate task network interface (ENI)<br/>Public IPv4 + private IPv4"]
    TASK["ECS task — RUNNING"]
    C["Backend Docker container<br/>Node.js listens on 0.0.0.0:4000"]
    SVC["ECS backend service<br/>Desired count: 1"]
    CL["ECS cluster: practice-cluster"]
    TD["Task definition: practice-backend-task<br/>Image, CPU, memory, ports, logs, roles"]
    ECR[("Amazon ECR<br/>practice-backend:v1")]
    CW[("CloudWatch Logs")]

    U --> IP --> IGW --> SG --> ENI --> TASK --> C
    SVC -. maintains .-> TASK
    CL -. groups .-> SVC
    TD -. configures .-> TASK
    ECR -. image pulled when task starts .-> C
    C -. application logs .-> CW

    classDef user fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px;
    classDef network fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px;
    classDef ecs fill:#ede9fe,stroke:#7c3aed,color:#3b0764,stroke-width:2px;
    classDef store fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px;
    class U,IP user;
    class IGW,SG,ENI network;
    class TASK,SVC,CL,TD,C ecs;
    class ECR,CW store;
```

### What happens when you open the backend URL?

Example:

``` text
http://TASK_PUBLIC_IP:4000/
```

1.  Your browser sends an HTTP request to the task's public IPv4 address
    on TCP port `4000`.
2.  The request enters the VPC through the Internet Gateway, provided
    the subnet has a route to that gateway.
3.  The task's network interface is associated with its security group.
4.  The security group checks the inbound rule. For your practice setup,
    it should allow TCP `4000` from your current public IP in CIDR `/32`
    format.
5.  If allowed, the packet reaches the task's network interface and is
    delivered to the container's mapped port.
6.  Your Node.js application must be listening on `0.0.0.0:4000`.
7.  The application returns an HTTP response.

**The browser does not open the ECS cluster, service or task
definition.** Those are ECS management resources. The actual network
destination is the Fargate task's network interface and the application
running inside its container.

> A task can show `RUNNING` while the API is unreachable. `RUNNING`
> means ECS started the task; it does not prove that the application is
> healthy or reachable.

------------------------------------------------------------------------

## 2. The AWS services --- what each one does

  -----------------------------------------------------------------------
  AWS component           Simple meaning          What it does in this
                                                  deployment
  ----------------------- ----------------------- -----------------------
  **Docker**              Packages your           Builds frontend and
                          application             backend container
                                                  images

  **Amazon ECR**          Private image registry  Stores your Docker
                                                  images and tags such as
                                                  `v1`

  **Amazon ECS**          Container orchestrator  Decides which tasks
                                                  should run and manages
                                                  services

  **ECS cluster**         Logical grouping        Groups ECS services and
                                                  tasks

  **Task definition**     Run instructions /      Defines image, CPU,
                          blueprint               memory, ports,
                                                  environment, logs and
                                                  IAM roles

  **ECS task**            A running instance of a Runs your container
                          task definition         workload

  **ECS service**         Task supervisor         Keeps the desired
                                                  number of tasks running
                                                  and replaces failed
                                                  tasks

  **AWS Fargate**         Serverless container    Supplies CPU and memory
                          compute                 without you managing
                                                  EC2 instances

  **VPC**                 Your private network in Contains subnets, route
                          AWS                     tables, security groups
                                                  and task network
                                                  interfaces

  **Subnet**              IP address range inside Places the task in an
                          a VPC                   Availability Zone

  **Internet Gateway      VPC internet gateway    Enables internet
  (IGW)**                                         connectivity for
                                                  resources with public
                                                  IPs and suitable routes

  **Security Group**      Stateful virtual        Allows or blocks
                          firewall                inbound and outbound
                                                  traffic for the task
                                                  ENI

  **CloudWatch Logs**     Log storage and viewing Receives container
                                                  stdout/stderr when
                                                  logging is configured

  **IAM execution role**  AWS permissions for     Allows ECS/Fargate to
                          task startup            pull private ECR images
                                                  and publish logs

  **IAM task role**       AWS permissions for     Used only if your
                          application code        application itself
                                                  calls AWS APIs
  -----------------------------------------------------------------------

### ECR is not ECS

These names are easy to confuse:

-   **ECR stores images.** It does not run your application.
-   **ECS runs and manages tasks.** It does not store the Docker image
    itself.
-   **Fargate supplies compute.** It runs the task without you
    provisioning an EC2 server.

Think of ECR as a warehouse for packaged containers and ECS/Fargate as
the system that takes a package and runs it.

------------------------------------------------------------------------

## 3. ECR --- where your Docker images live

You created two private ECR repositories:

``` text
Amazon ECR
├── practice-frontend
│   └── v1
└── practice-backend
    └── v1
```

A repository can contain multiple image versions (tags):

``` text
practice-backend
├── v1
├── v2
└── v3
```

A tag is a label for an image version. It is not automatically a backup
or a deployment. ECS uses the image URI in the task definition to know
which image to pull.

Example image URI:

``` text
ACCOUNT_ID.dkr.ecr.ap-south-2.amazonaws.com/practice-backend:v1
```

When a new task starts, Fargate/ECS uses the task execution role to
authenticate and pull the image from ECR. The image is then used to
create the container.

**Important:** ECR does not receive a user's HTTP request. It is
involved when a task needs its container image, not every time a browser
calls your API.

------------------------------------------------------------------------

## 4. ECS cluster --- what it is and is not

Your cluster is:

``` text
practice-cluster
```

A cluster is a logical ECS grouping. It can contain multiple services
and standalone tasks.

``` text
ECS
└── Cluster: practice-cluster
    ├── backend-service
    │   └── backend task (running)
    └── frontend-service
        └── frontend task (running)
```

A cluster is **not** the Docker container, not the public IP, and not a
physical server.

With Fargate, you do not choose or manage the underlying EC2 machines.
ECS uses the cluster to organize and manage the workloads.

### Cluster settings versus task resources

Cluster-level settings and task-level resources are different:

-   Cluster settings can include monitoring features such as Container
    Insights and other ECS configuration.
-   CPU and memory for an individual Fargate workload are selected in
    its task definition.
-   Fargate does not mean that you have a server or GPU attached to the
    cluster that you can freely allocate to containers.

------------------------------------------------------------------------

## 5. Task definition --- the blueprint

Your backend task definition family is:

``` text
practice-backend-task
```

A task definition is a versioned configuration. Registering a change
creates a new revision:

``` text
practice-backend-task:1
practice-backend-task:2
practice-backend-task:3
```

A task definition tells ECS/Fargate:

1.  Which image to pull from ECR.
2.  Which CPU and memory size to allocate.
3.  Which container port to expose to the task network.
4.  Which environment variables and secrets to provide.
5.  Where to send container logs.
6.  Which IAM execution role and optional task role to use.
7.  What container health check or storage configuration to use, if
    configured.

### Example backend task definition

  -------------------------------------------------------------------------
  Setting                 Example                   Meaning
  ----------------------- ------------------------- -----------------------
  Family                  `practice-backend-task`   Name grouping revisions

  Launch type / capacity  Fargate                   Use Fargate compute

  OS / architecture       Linux / X86_64            Container runtime
                                                    platform

  Network mode            `awsvpc`                  Task gets its own
                                                    network interface

  CPU                     `0.25 vCPU`               CPU allocation for the
                                                    task

  Memory                  `0.5 GB`                  Memory allocation for
                                                    the task

  Container name          `backend`                 Name inside the task
                                                    definition

  Image                   ECR backend image URI     Image used to create
                                                    the container

  Container port          `4000`                    Port your backend
                                                    listens on

  Protocol                TCP                       Transport protocol

  Execution role          `ecsTaskExecutionRole`    Allows image pull and
                                                    configured log delivery

  Log driver              `awslogs`                 Sends container logs to
                                                    CloudWatch
  -------------------------------------------------------------------------

Use the actual values shown in your registered task definition as the
source of truth. The table above illustrates the configuration discussed
in this deployment.

### Task definition versus task

-   **Task definition:** the recipe.
-   **Task:** one running copy made from that recipe.

For example, one task definition can be used to launch one, two, or ten
tasks. Each running copy is a separate task with its own task network
interface.

------------------------------------------------------------------------

## 6. CPU, memory and GPU explained

### CPU

CPU is the processing capacity available to your task.

For example:

-   `0.25 vCPU` = one quarter of a virtual CPU allocation.
-   `0.5 vCPU` = half of a virtual CPU allocation.

More CPU can help when the application performs CPU-heavy work, such as
processing large files or doing intensive calculations. It does not
automatically make every request faster; database latency and external
API calls may be the bottleneck.

### Memory (RAM)

Memory is the working space available to the task.

For example:

-   `0.5 GB` = a small memory allocation for a lightweight service.
-   `1 GB` = more room for Node.js, dependencies and in-memory data.

If the container exceeds its available memory, it can be terminated.
Check CloudWatch logs and ECS stopped reasons if tasks repeatedly stop.

### GPU

A GPU is a processor designed for highly parallel workloads, such as
machine learning inference, graphics and certain scientific
calculations.

**For this practice backend, you do not need a GPU.** A normal Node.js
REST API generally uses CPU and RAM.

Do not confuse a console field or optional GPU-related setting with an
actual GPU being allocated. Standard ECS Fargate tasks do not provide
GPU resource allocation. ECS GPU workloads generally use ECS on EC2 with
compatible GPU instances and the required NVIDIA configuration.

### Why CPU and memory are in the task definition

Fargate needs to know how much compute to provision for each task. The
task definition specifies the task-level CPU and memory combination.
Fargate supports only certain combinations, so you cannot enter any
arbitrary pair.

Your earlier example, `0.25 vCPU` and `0.5 GB`, is a valid Linux Fargate
size.

------------------------------------------------------------------------

## 7. ECS service --- the supervisor

Your backend service might be named `backend-service` (use the exact
service name visible in your cluster).

The service tells ECS how many copies of a task you want to keep
running.

Example:

``` text
Service: backend-service
Task definition: practice-backend-task:2
Desired tasks: 1
Running tasks: 1
```

If the task crashes or is stopped unexpectedly, ECS attempts to start a
replacement to return to the desired count, assuming the configuration
and capacity allow it.

### Desired count examples

    Desired count Meaning
  --------------- --------------------------
                1 Keep one task running
                2 Keep two tasks running
                3 Keep three tasks running

More tasks can improve availability and capacity, but they also cost
more. Without a load balancer, multiple tasks do not automatically give
you one stable public endpoint.

### Rolling update

When you update the service to use a newer task definition revision, ECS
can start replacement tasks and stop old ones according to the
deployment configuration.

Example:

``` text
Old service: backend task definition :1
                  |
                  | Update service
                  v
New service: backend task definition :2
                  |
                  v
New task starts and becomes healthy
                  |
                  v
Old task is stopped
```

The actual deployment order depends on the minimum and maximum healthy
task percentages and health checks.

------------------------------------------------------------------------

## 8. Fargate --- where your container gets compute

Fargate is the serverless compute engine for containers.

With Fargate:

-   You do not launch or patch EC2 instances.
-   You do not install Docker on an EC2 server.
-   You choose task CPU and memory.
-   AWS provisions the underlying compute for the task.
-   You pay for the Fargate resources while tasks are running, subject
    to the applicable regional pricing and billing rules.

Compare:

  -----------------------------------------------------------------------
  ECS with Fargate                    ECS with EC2
  ----------------------------------- -----------------------------------
  AWS manages underlying servers      You manage EC2 capacity

  Select task CPU and memory          Manage EC2 instance capacity and
                                      task placement

  No EC2 instance to patch            You patch and maintain instances

  Convenient for learning and managed Can be more economical at sustained
  containers                          utilization, but requires server
                                      management
  -----------------------------------------------------------------------

**ECS is the orchestrator; Fargate is the compute option.** They are not
competing services.

------------------------------------------------------------------------

## 9. VPC, subnets, route tables and public IP

Your ECS task runs inside a VPC.

``` text
VPC
├── Public subnet (Availability Zone A)
│   └── Fargate task ENI
├── Public subnet (Availability Zone B)
└── Public subnet (Availability Zone C)

Route table:
0.0.0.0/0  →  Internet Gateway
```

A subnet is a range of private IP addresses inside the VPC. A task's ENI
receives a private IP. If public IP assignment is enabled, it also
receives a public IPv4 address.

For direct internet access, all of these must line up:

1.  The task has a public IP.
2.  The subnet route table has a default route to an Internet Gateway.
3.  The security group allows the inbound port from the client.
4.  The application listens on the correct interface and port.

A public IP alone does not guarantee connectivity.

### Why the task has an ENI

With Fargate `awsvpc` networking, each task receives its own Elastic
Network Interface (ENI). The ENI is where its VPC networking
configuration is attached, including security groups and IP addresses.

This is why you find the task's public IP in the task's networking
details.

------------------------------------------------------------------------

## 10. Security groups --- your virtual firewall

A security group is attached to a network interface, such as the Fargate
task ENI. It is not attached to the ECS cluster or task definition.

For your direct backend test, the intended rule is:

### Backend security group --- temporary direct access

**Inbound**

  ---------------------------------------------------------------------------------
  Type          Protocol                   Port Source                Purpose
  ------------- ------------- ----------------- --------------------- -------------
  Custom TCP    TCP                        4000 `YOUR_PUBLIC_IP/32`   Allow your
                                                                      computer to
                                                                      call the
                                                                      backend

  ---------------------------------------------------------------------------------

**Outbound**

  --------------------------------------------------------------------------
  Type           Protocol       Port           Destination    Purpose
  -------------- -------------- -------------- -------------- --------------
  All traffic    All            All            `0.0.0.0/0`    Allow outbound
                                                              IPv4
                                                              connections

  --------------------------------------------------------------------------

`/32` means one IPv4 address only. If your internet provider changes
your public IP, you may need to update this inbound rule.

Security groups are **stateful**: when an inbound request is allowed,
its response traffic is automatically allowed back. You do not need to
add a separate outbound rule just for the response. The broad outbound
rule above is retained for this practice configuration so the
application can make outbound connections.

### Later, when you add an Application Load Balancer

The recommended arrangement changes:

-   ALB security group: allow inbound HTTP/HTTPS from internet clients.
-   Backend task security group: allow inbound port `4000` only from the
    ALB security group.
-   Do not expose the backend task directly to the whole internet.

Do not leave a broad `0.0.0.0/0` inbound rule on the backend port in a
production deployment.

------------------------------------------------------------------------

## 11. IAM execution role versus task role

These two roles serve different purposes.

### Task execution role

Example: `ecsTaskExecutionRole`

Used by ECS/Fargate infrastructure to perform startup operations, such
as:

-   Pulling a private image from ECR.
-   Sending logs to CloudWatch.
-   Retrieving configured secrets when the role has the necessary
    permissions.

### Task role

Used by your application code inside the container to call AWS services.

Examples:

-   Backend uploads a file to S3.
-   Backend reads an item from DynamoDB.

If your backend does not call AWS APIs, it may not need an application
task role with additional permissions.

**Never put AWS access keys directly in your Docker image.** Use IAM
roles and appropriate secret storage.

------------------------------------------------------------------------

## 12. CloudWatch --- logs and troubleshooting

When the `awslogs` driver is configured, your container's standard
output and standard error can be sent to CloudWatch Logs.

For example, in Node.js:

``` javascript
console.log("Backend started on port 4000");
console.error("Database connection failed");
```

You can inspect these logs from:

``` text
ECS
  → Clusters
    → practice-cluster
      → Tasks
        → Your running task
          → Logs
```

Use CloudWatch to investigate:

-   Application startup errors.
-   Missing environment variables.
-   Database connection failures.
-   Unhandled application exceptions.

A task showing `RUNNING` is not the same as a successful application
health check. Configure a real health check if you want ECS or a load
balancer to verify application health.

------------------------------------------------------------------------

## 13. Frontend and backend --- the next architecture

You currently have two independent container workloads. A useful next
step is one Application Load Balancer (ALB) with path-based routing.

``` mermaid
flowchart TB
    USER["🌐 Browser"]
    ALB["Application Load Balancer<br/>Public HTTP/HTTPS endpoint"]
    FRONT["Frontend target group<br/>Frontend ECS service"]
    BACK["Backend target group<br/>Backend ECS service"]
    FT["Frontend Fargate task"]
    BT["Backend Fargate task"]

    USER --> ALB
    ALB -->|"Default route /"| FRONT --> FT
    ALB -->|"/api/*"| BACK --> BT

    classDef edge fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px;
    classDef app fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px;
    class USER,ALB edge;
    class FRONT,BACK,FT,BT app;
```

For example:

``` text
https://your-alb-dns-name/          → Frontend
https://your-alb-dns-name/api/users → Backend
```

The ALB is not part of your current direct-public-IP backend
architecture. It is a later improvement that gives users one stable
entry point and lets you keep backend tasks private.

For browser-based frontend code, call the backend through the ALB URL
(or a same-origin `/api` path). An ECS internal service name is not
resolvable by a user's browser on the public internet.

------------------------------------------------------------------------

## 14. Manual deployment lifecycle

Your current manual workflow is:

``` mermaid
flowchart TD
    CODE["Application code changes"]
    BUILD["Build Docker image locally"]
    TAG["Tag image: v2"]
    PUSH["Push image to ECR"]
    REV["Register new task definition revision"]
    UPDATE["Update ECS service to new revision"]
    START["Fargate starts replacement task"]
    CHECK["Verify logs and application response"]
    OLD["Old task is replaced"]

    CODE --> BUILD --> TAG --> PUSH --> REV --> UPDATE --> START --> CHECK --> OLD

    classDef local fill:#dbeafe,stroke:#2563eb,color:#172554;
    classDef aws fill:#ede9fe,stroke:#7c3aed,color:#3b0764;
    class CODE,BUILD,TAG local;
    class PUSH,REV,UPDATE,START,CHECK,OLD aws;
```

For a backend-only update, you generally do not need to rebuild or
redeploy the frontend.

------------------------------------------------------------------------

## 15. Common misunderstandings to avoid

  -----------------------------------------------------------------------
  Misunderstanding                    Correct explanation
  ----------------------------------- -----------------------------------
  ECR runs my backend                 ECR stores the image; Fargate runs
                                      the container

  ECS cluster is my server            Cluster is a logical grouping, not
                                      a server

  Task definition is a running        It is a blueprint; a task is the
  container                           running workload

  Service is the container            Service maintains the desired
                                      number of tasks

  Public IP belongs to the cluster    The public IP is associated with
                                      the task's network interface

  Security group belongs to the task  It is associated with the task ENI
  definition                          

  RUNNING means API works             It only confirms task state, not
                                      end-to-end API health

  GPU is needed for every container   A normal Node.js API usually needs
                                      CPU and RAM only

  ECR is involved in every API        ECR is used to pull images when
  request                             tasks start; HTTP traffic goes to
                                      the running task
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 16. Final revision checklist

Use this to test your understanding:

-   [ ] I know why ECR and ECS are different.
-   [ ] I know the difference between cluster, task definition, task and
    service.
-   [ ] I know why Fargate needs CPU and memory.
-   [ ] I know that my task has its own ENI.
-   [ ] I know where the task public IP comes from.
-   [ ] I know how the security group permits TCP port 4000.
-   [ ] I know the difference between execution role and task role.
-   [ ] I know where to find container logs.
-   [ ] I know how to deploy a new image version without rebuilding the
    other service.

## 17. Cost and cleanup warning

A running Fargate task incurs compute charges while it is running. Other
resources, including ECR image storage, CloudWatch log storage/ingestion
and public IPv4 addresses, can also incur charges. A cluster by itself
is not the same as paying for a running task.

When you finish practising, reduce the service's desired count to `0` or
delete the service and clean up unused resources. If you delete a
service, verify that no standalone tasks remain. Keep only resources you
intentionally want to retain.

------------------------------------------------------------------------

**The most important mental model:**

-   **ECR = stores the image**
-   **Task definition = describes how to run it**
-   **ECS service = decides how many copies should run**
-   **ECS task = one running copy**
-   **Fargate = supplies the compute**
-   **VPC + subnet + ENI + security group = network connectivity**
-   **CloudWatch = logs and monitoring**

That is the foundation of your current AWS container deployment.
